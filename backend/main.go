package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"time"

	_ "github.com/mattn/go-sqlite3"
)

// VideoStatus represents the current state of a video processing job
type VideoStatus string

const (
	StatusUploaded    VideoStatus = "uploaded"
	StatusTranscoding VideoStatus = "transcoding"
	StatusPackaging   VideoStatus = "packaging"
	StatusComplete    VideoStatus = "complete"
	StatusFailed      VideoStatus = "failed"
)

// VideoJob represents a video processing job with all its metadata
type VideoJob struct {
	ID           string      `json:"id"`
	Filename     string      `json:"filename"`
	Status       VideoStatus `json:"status"`
	UploadedAt   time.Time   `json:"uploaded_at"`
	CompletedAt  *time.Time  `json:"completed_at,omitempty"`
	Error        string      `json:"error,omitempty"`
	ManifestURL  string      `json:"manifest_url,omitempty"`
	ThumbnailURL string      `json:"thumbnail_url,omitempty"`
	Duration     float64     `json:"duration,omitempty"`
	FileSize     int64       `json:"file_size,omitempty"`
}

// VideoStore manages video jobs with thread-safe operations and SQLite persistence
type VideoStore struct {
	mu sync.RWMutex
	db *sql.DB
}

// NewVideoStore creates a new video store instance with SQLite backend
func NewVideoStore(dbPath string) (*VideoStore, error) {
	db, err := sql.Open("sqlite3", dbPath)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	// Create table if it doesn't exist
	schema := `
	CREATE TABLE IF NOT EXISTS video_jobs (
		id TEXT PRIMARY KEY,
		filename TEXT NOT NULL,
		status TEXT NOT NULL,
		uploaded_at DATETIME NOT NULL,
		completed_at DATETIME,
		error TEXT,
		manifest_url TEXT,
		thumbnail_url TEXT,
		duration REAL,
		file_size INTEGER
	);
	CREATE INDEX IF NOT EXISTS idx_status ON video_jobs(status);
	CREATE INDEX IF NOT EXISTS idx_uploaded_at ON video_jobs(uploaded_at DESC);
	`

	if _, err := db.Exec(schema); err != nil {
		return nil, fmt.Errorf("failed to create schema: %w", err)
	}

	log.Println("SQLite database initialized successfully")

	return &VideoStore{
		db: db,
	}, nil
}

// Close closes the database connection
func (vs *VideoStore) Close() error {
	return vs.db.Close()
}

// Add adds a new video job to the store
func (vs *VideoStore) Add(job *VideoJob) error {
	vs.mu.Lock()
	defer vs.mu.Unlock()

	query := `
		INSERT INTO video_jobs (id, filename, status, uploaded_at, completed_at, error, manifest_url, thumbnail_url, duration, file_size)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`

	var completedAt interface{}
	if job.CompletedAt != nil {
		completedAt = job.CompletedAt
	}

	_, err := vs.db.Exec(query,
		job.ID,
		job.Filename,
		job.Status,
		job.UploadedAt,
		completedAt,
		job.Error,
		job.ManifestURL,
		job.ThumbnailURL,
		job.Duration,
		job.FileSize,
	)

	if err != nil {
		return fmt.Errorf("failed to insert job: %w", err)
	}

	return nil
}

// Get retrieves a video job by ID
func (vs *VideoStore) Get(id string) (*VideoJob, bool) {
	vs.mu.RLock()
	defer vs.mu.RUnlock()

	query := `
		SELECT id, filename, status, uploaded_at, completed_at, error, manifest_url, thumbnail_url, duration, file_size
		FROM video_jobs
		WHERE id = ?
	`

	job := &VideoJob{}
	var completedAt sql.NullTime
	var errorMsg sql.NullString
	var manifestURL sql.NullString
	var thumbnailURL sql.NullString
	var duration sql.NullFloat64
	var fileSize sql.NullInt64

	err := vs.db.QueryRow(query, id).Scan(
		&job.ID,
		&job.Filename,
		&job.Status,
		&job.UploadedAt,
		&completedAt,
		&errorMsg,
		&manifestURL,
		&thumbnailURL,
		&duration,
		&fileSize,
	)

	if err == sql.ErrNoRows {
		return nil, false
	}

	if err != nil {
		log.Printf("Error retrieving job %s: %v", id, err)
		return nil, false
	}

	if completedAt.Valid {
		job.CompletedAt = &completedAt.Time
	}
	if errorMsg.Valid {
		job.Error = errorMsg.String
	}
	if manifestURL.Valid {
		job.ManifestURL = manifestURL.String
	}
	if thumbnailURL.Valid {
		job.ThumbnailURL = thumbnailURL.String
	}
	if duration.Valid {
		job.Duration = duration.Float64
	}
	if fileSize.Valid {
		job.FileSize = fileSize.Int64
	}

	return job, true
}

// List returns all video jobs ordered by upload time (newest first)
func (vs *VideoStore) List() []*VideoJob {
	vs.mu.RLock()
	defer vs.mu.RUnlock()

	query := `
		SELECT id, filename, status, uploaded_at, completed_at, error, manifest_url, thumbnail_url, duration, file_size
		FROM video_jobs
		ORDER BY uploaded_at DESC
	`

	rows, err := vs.db.Query(query)
	if err != nil {
		log.Printf("Error listing jobs: %v", err)
		return []*VideoJob{}
	}
	defer rows.Close()

	jobs := make([]*VideoJob, 0)

	for rows.Next() {
		job := &VideoJob{}
		var completedAt sql.NullTime
		var errorMsg sql.NullString
		var manifestURL sql.NullString
		var thumbnailURL sql.NullString
		var duration sql.NullFloat64
		var fileSize sql.NullInt64

		err := rows.Scan(
			&job.ID,
			&job.Filename,
			&job.Status,
			&job.UploadedAt,
			&completedAt,
			&errorMsg,
			&manifestURL,
			&thumbnailURL,
			&duration,
			&fileSize,
		)

		if err != nil {
			log.Printf("Error scanning job: %v", err)
			continue
		}

		if completedAt.Valid {
			job.CompletedAt = &completedAt.Time
		}
		if errorMsg.Valid {
			job.Error = errorMsg.String
		}
		if manifestURL.Valid {
			job.ManifestURL = manifestURL.String
		}
		if thumbnailURL.Valid {
			job.ThumbnailURL = thumbnailURL.String
		}
		if duration.Valid {
			job.Duration = duration.Float64
		}
		if fileSize.Valid {
			job.FileSize = fileSize.Int64
		}

		jobs = append(jobs, job)
	}

	return jobs
}

// UpdateStatus updates the status of a video job
func (vs *VideoStore) UpdateStatus(id string, status VideoStatus, errorMsg string) error {
	vs.mu.Lock()
	defer vs.mu.Unlock()

	var completedAt interface{}
	if status == StatusComplete || status == StatusFailed {
		now := time.Now()
		completedAt = now
	}

	query := `
		UPDATE video_jobs
		SET status = ?, error = ?, completed_at = ?
		WHERE id = ?
	`

	_, err := vs.db.Exec(query, status, errorMsg, completedAt, id)
	if err != nil {
		return fmt.Errorf("failed to update status: %w", err)
	}

	return nil
}

// UpdateManifestURL updates the manifest URL for a completed job
func (vs *VideoStore) UpdateManifestURL(id string, manifestURL string) error {
	vs.mu.Lock()
	defer vs.mu.Unlock()

	query := `UPDATE video_jobs SET manifest_url = ? WHERE id = ?`
	_, err := vs.db.Exec(query, manifestURL, id)
	if err != nil {
		return fmt.Errorf("failed to update manifest URL: %w", err)
	}

	return nil
}

// WorkerPool manages background processing workers
type WorkerPool struct {
	jobQueue chan string
	store    *VideoStore
	workers  int
}

// NewWorkerPool creates a new worker pool
func NewWorkerPool(workers int, store *VideoStore) *WorkerPool {
	return &WorkerPool{
		jobQueue: make(chan string, 100),
		store:    store,
		workers:  workers,
	}
}

// Start initializes and starts all workers
func (wp *WorkerPool) Start() {
	for i := 0; i < wp.workers; i++ {
		go wp.worker(i)
	}
	log.Printf("Started %d workers", wp.workers)
}

// Submit adds a job to the processing queue
func (wp *WorkerPool) Submit(jobID string) {
	wp.jobQueue <- jobID
}

// worker processes jobs from the queue
func (wp *WorkerPool) worker(id int) {
	log.Printf("Worker %d started", id)
	for jobID := range wp.jobQueue {
		log.Printf("Worker %d processing job %s", id, jobID)
		wp.processVideo(jobID)
	}
}

// processVideo handles the complete video processing pipeline
func (wp *WorkerPool) processVideo(jobID string) {
	job, exists := wp.store.Get(jobID)
	if !exists {
		log.Printf("Job %s not found", jobID)
		return
	}

	// Create working directories
	workDir := filepath.Join("videos", jobID)
	outputDir := filepath.Join(workDir, "packaged_output")
	if err := os.MkdirAll(outputDir, 0755); err != nil {
		if err := wp.store.UpdateStatus(jobID, StatusFailed, fmt.Sprintf("Failed to create directories: %v", err)); err != nil {
			log.Printf("Failed to update status for job %s: %v", jobID, err)
		}
		return
	}

	inputPath := filepath.Join(workDir, job.Filename)

	// Step 1: Transcoding
	if err := wp.store.UpdateStatus(jobID, StatusTranscoding, ""); err != nil {
		log.Printf("Failed to update status for job %s: %v", jobID, err)
	}
	if err := wp.transcodeVideo(workDir, inputPath); err != nil {
		if err := wp.store.UpdateStatus(jobID, StatusFailed, fmt.Sprintf("Transcoding failed: %v", err)); err != nil {
			log.Printf("Failed to update status for job %s: %v", jobID, err)
		}
		return
	}

	// Step 2: Packaging
	if err := wp.store.UpdateStatus(jobID, StatusPackaging, ""); err != nil {
		log.Printf("Failed to update status for job %s: %v", jobID, err)
	}
	if err := wp.packageVideo(workDir); err != nil {
		if err := wp.store.UpdateStatus(jobID, StatusFailed, fmt.Sprintf("Packaging failed: %v", err)); err != nil {
			log.Printf("Failed to update status for job %s: %v", jobID, err)
		}
		return
	}

	// Update job with manifest URL
	manifestURL := fmt.Sprintf("/videos/%s/packaged_output/manifest.mpd", jobID)
	if err := wp.store.UpdateManifestURL(jobID, manifestURL); err != nil {
		log.Printf("Failed to update manifest URL for job %s: %v", jobID, err)
	}
	if err := wp.store.UpdateStatus(jobID, StatusComplete, ""); err != nil {
		log.Printf("Failed to update status for job %s: %v", jobID, err)
	}
	log.Printf("Job %s completed successfully", jobID)
}

// transcodeVideo performs video transcoding using ffmpeg
func (wp *WorkerPool) transcodeVideo(workDir, inputPath string) error {
	log.Printf("Starting transcoding for %s", inputPath)

	// Build ffmpeg command
	cmd := exec.Command("ffmpeg",
		"-y",
		"-i", inputPath,
		"-filter_complex", "[0:v]split=2[v0][v1];[v0]scale=1280:-2[v0out];[v1]scale=640:-2[v1out]",
		"-map", "[v0out]",
		"-c:v", "libx264",
		"-b:v", "2500k",
		"-maxrate", "2750k",
		"-bufsize", "5000k",
		"-profile:v", "high",
		"-g", "48",
		"-keyint_min", "48",
		"-sc_threshold", "0",
		"-preset", "fast",
		filepath.Join(workDir, "intermediate_720p.mp4"),
		"-map", "[v1out]",
		"-c:v", "libx264",
		"-b:v", "600k",
		"-maxrate", "660k",
		"-bufsize", "1200k",
		"-profile:v", "main",
		"-g", "48",
		"-keyint_min", "48",
		"-sc_threshold", "0",
		"-preset", "fast",
		filepath.Join(workDir, "intermediate_360p.mp4"),
		"-map", "0:a",
		"-c:a", "aac",
		"-b:a", "128k",
		"-ar", "48000",
		filepath.Join(workDir, "intermediate_audio.mp4"),
	)

	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("FFmpeg error: %s", string(output))
		return fmt.Errorf("ffmpeg failed: %w", err)
	}

	log.Printf("Transcoding completed for %s", inputPath)
	return nil
}

// packageVideo performs video packaging using Shaka Packager
func (wp *WorkerPool) packageVideo(workDir string) error {
	log.Printf("Starting packaging for %s", workDir)

	outputDir := filepath.Join(workDir, "packaged_output")

	// Build packager command
	cmd := exec.Command("packager",
		fmt.Sprintf("in=%s,stream=video,output=%s,init_segment=%s",
			filepath.Join(workDir, "intermediate_720p.mp4"),
			filepath.Join(outputDir, "stream-720p-$Number$.mp4"),
			filepath.Join(outputDir, "init-720p.mp4")),
		fmt.Sprintf("in=%s,stream=video,output=%s,init_segment=%s",
			filepath.Join(workDir, "intermediate_360p.mp4"),
			filepath.Join(outputDir, "stream-360p-$Number$.mp4"),
			filepath.Join(outputDir, "init-360p.mp4")),
		fmt.Sprintf("in=%s,stream=audio,output=%s,init_segment=%s",
			filepath.Join(workDir, "intermediate_audio.mp4"),
			filepath.Join(outputDir, "stream-audio-$Number$.mp4"),
			filepath.Join(outputDir, "init-audio.mp4")),
		"--mpd_output", filepath.Join(outputDir, "manifest.mpd"),
		"--segment_duration", "4",
		"--fragment_duration", "2",
		"--generate_sidx_in_media_segments",
	)

	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("Packager error: %s", string(output))
		return fmt.Errorf("packager failed: %w", err)
	}

	log.Printf("Packaging completed for %s", workDir)
	return nil
}

// Server represents the HTTP server with all dependencies
type Server struct {
	store      *VideoStore
	workerPool *WorkerPool
	mux        *http.ServeMux
}

// NewServer creates a new server instance
func NewServer(store *VideoStore, workerPool *WorkerPool) *Server {
	s := &Server{
		store:      store,
		workerPool: workerPool,
		mux:        http.NewServeMux(),
	}
	s.routes()
	return s
}

// routes configures all HTTP routes
func (s *Server) routes() {
	s.mux.HandleFunc("/api/videos/upload", s.handleUpload)
	s.mux.HandleFunc("/api/videos", s.handleListVideos)
	s.mux.HandleFunc("/api/videos/", s.handleVideoDetails)
	s.mux.Handle("/videos/", http.StripPrefix("/videos/", http.FileServer(http.Dir("videos"))))
	s.mux.HandleFunc("/health", s.handleHealth)
}

// ServeHTTP implements the http.Handler interface
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// Enable CORS for all requests
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	s.mux.ServeHTTP(w, r)
}

// handleUpload handles video upload requests
func (s *Server) handleUpload(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Parse multipart form (max 500MB)
	if err := r.ParseMultipartForm(500 << 20); err != nil {
		http.Error(w, "Failed to parse form", http.StatusBadRequest)
		return
	}

	file, header, err := r.FormFile("video")
	if err != nil {
		http.Error(w, "Failed to get video file", http.StatusBadRequest)
		return
	}
	defer file.Close()

	// Generate unique job ID
	jobID := fmt.Sprintf("%d", time.Now().UnixNano())

	// Create job directory
	jobDir := filepath.Join("videos", jobID)
	if err := os.MkdirAll(jobDir, 0755); err != nil {
		http.Error(w, "Failed to create job directory", http.StatusInternalServerError)
		return
	}

	// Save uploaded file
	destPath := filepath.Join(jobDir, header.Filename)
	dest, err := os.Create(destPath)
	if err != nil {
		http.Error(w, "Failed to create destination file", http.StatusInternalServerError)
		return
	}
	defer dest.Close()

	fileSize, err := io.Copy(dest, file)
	if err != nil {
		http.Error(w, "Failed to save file", http.StatusInternalServerError)
		return
	}

	// Create video job
	job := &VideoJob{
		ID:         jobID,
		Filename:   header.Filename,
		Status:     StatusUploaded,
		UploadedAt: time.Now(),
		FileSize:   fileSize,
	}

	if err := s.store.Add(job); err != nil {
		log.Printf("Failed to add job to database: %v", err)
		http.Error(w, "Failed to save job", http.StatusInternalServerError)
		return
	}

	s.workerPool.Submit(jobID)

	// Return job details
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(job)
}

// handleListVideos returns a list of all video jobs
func (s *Server) handleListVideos(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	jobs := s.store.List()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"videos": jobs,
		"total":  len(jobs),
	})
}

// handleVideoDetails returns details for a specific video job
func (s *Server) handleVideoDetails(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Extract video ID from path
	videoID := filepath.Base(r.URL.Path)
	if videoID == "" || videoID == "videos" {
		http.Error(w, "Video ID required", http.StatusBadRequest)
		return
	}

	job, exists := s.store.Get(videoID)
	if !exists {
		http.Error(w, "Video not found", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(job)
}

// handleHealth returns server health status
func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"status": "healthy",
		"time":   time.Now().Format(time.RFC3339),
	})
}

func main() {
	// Create videos directory if it doesn't exist
	if err := os.MkdirAll("videos", 0755); err != nil {
		log.Fatalf("Failed to create videos directory: %v", err)
	}

	// Initialize SQLite database
	store, err := NewVideoStore("videos.db")
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer store.Close()

	// Initialize worker pool
	workerPool := NewWorkerPool(4, store) // 4 concurrent workers
	workerPool.Start()

	server := NewServer(store, workerPool)

	// Start HTTP server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := fmt.Sprintf(":%s", port)
	log.Printf("Server starting on %s", addr)
	log.Printf("Database: videos.db")
	log.Printf("Upload endpoint: http://localhost%s/api/videos/upload", addr)
	log.Printf("List videos: http://localhost%s/api/videos", addr)
	log.Printf("Health check: http://localhost%s/health", addr)

	if err := http.ListenAndServe(addr, server); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
