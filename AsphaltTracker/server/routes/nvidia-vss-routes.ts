// Enhanced NVIDIA VSS Routes
// Real-time video analytics with NVIDIA VSS integration

import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { nvidiaVSSService } from '../services/nvidia-vss-service.js';

const router = Router();

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads/videos';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|avi|mov|wmv|flv|webm|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

/**
 * Health check for NVIDIA VSS service
 */
router.get('/health', async (req, res) => {
  try {
    const health = await nvidiaVSSService.healthCheck();
    res.json({
      success: true,
      service: 'nvidia-vss',
      status: health.success ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      ...health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      service: 'nvidia-vss',
      status: 'error'
    });
  }
});

/**
 * Analyze video with NVIDIA VILA
 */
router.post('/analyze', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No video file provided'
      });
    }

    const { prompt, confidence, analysisTypes } = req.body;
    
    console.log(`🎬 Analyzing video: ${req.file.filename}`);

    const result = await nvidiaVSSService.analyzeVideoWithVILA({
      videoPath: req.file.path,
      prompt: prompt || 'Analyze this construction site video for equipment, workers, safety compliance, and activities',
      confidence: parseFloat(confidence) || 0.7,
      analysisTypes: analysisTypes ? JSON.parse(analysisTypes) : ['object_detection', 'safety_analysis']
    });

    // Clean up uploaded file after processing
    setTimeout(() => {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }, 60000); // Delete after 1 minute

    res.json({
      success: result.success,
      data: {
        filename: req.file.filename,
        analysis: result.analysis,
        objects: result.objects,
        confidence: result.confidence,
        processingTime: result.processingTime,
        model: 'nvidia/vila'
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Video analysis failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Process video for safety monitoring
 */
router.post('/safety-analysis', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No video file provided'
      });
    }

    console.log(`🛡️ Processing safety analysis for: ${req.file.filename}`);

    const result = await nvidiaVSSService.processSafetyMonitoring(req.file.path);

    // Clean up uploaded file after processing
    setTimeout(() => {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }, 60000);

    res.json({
      success: result.success,
      data: {
        filename: req.file.filename,
        analysis: result.analysis,
        objects: result.objects,
        summary: result.summary,
        confidence: result.confidence,
        processingTime: result.processingTime,
        safetyAlerts: extractSafetyAlerts(result.analysis),
        complianceScore: calculateComplianceScore(result.analysis)
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Safety analysis failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Generate video summary
 */
router.post('/summarize', async (req, res) => {
  try {
    const { prompt, context } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required'
      });
    }

    console.log(`📝 Generating summary with Llama`);

    const result = await nvidiaVSSService.generateSummaryWithLlama(prompt, context);

    res.json({
      success: result.success,
      data: {
        summary: result.text,
        model: 'meta/llama-3.1-70b-instruct'
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Summary generation failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Search videos using natural language
 */
router.post('/search', async (req, res) => {
  try {
    const { query, videoIds, maxResults, confidence } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    console.log(`🔍 Searching videos for: "${query}"`);

    const result = await nvidiaVSSService.searchVideos({
      query,
      videoIds,
      maxResults: maxResults || 10,
      confidence: confidence || 0.7
    });

    res.json({
      success: result.success,
      data: {
        query,
        results: result.results,
        count: result.results?.length || 0
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Video search failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Create embeddings for text
 */
router.post('/embeddings', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required'
      });
    }

    console.log(`🔗 Creating embeddings for text`);

    const result = await nvidiaVSSService.createEmbeddings(text);

    res.json({
      success: result.success,
      data: {
        embeddings: result.embeddings,
        dimensions: result.embeddings?.length || 0,
        model: 'nvidia/llama-3_2-nv-embedqa-1b-v2'
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Embedding creation failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Transcribe audio from video
 */
router.post('/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No audio file provided'
      });
    }

    console.log(`🎤 Transcribing audio: ${req.file.filename}`);

    const result = await nvidiaVSSService.transcribeAudio(req.file.path);

    // Clean up uploaded file
    setTimeout(() => {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }, 30000);

    res.json({
      success: result.success,
      data: {
        filename: req.file.filename,
        transcript: result.transcript,
        confidence: result.confidence,
        model: 'nvidia/parakeet-ctc-0_6b-asr'
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Audio transcription failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get job status for long-running operations
 */
router.get('/jobs/:jobId/status', async (req, res) => {
  try {
    const { jobId } = req.params;

    const result = await nvidiaVSSService.getJobStatus(jobId);

    res.json({
      success: result.success,
      data: {
        jobId,
        status: result.status,
        result: result.result
      },
      error: result.error
    });

  } catch (error) {
    console.error('❌ Failed to get job status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Helper functions
function extractSafetyAlerts(analysis: any): any[] {
  if (!analysis || !analysis.objects) return [];

  const alerts = [];
  
  for (const obj of analysis.objects) {
    // Check for PPE violations
    if (obj.category === 'construction_worker' && obj.confidence > 0.8) {
      // Check if worker has required PPE
      const nearbyPPE = analysis.objects.filter((item: any) => 
        ['hard_hat', 'safety_vest', 'safety_boots'].includes(item.category) &&
        isNearby(obj.bbox, item.bbox)
      );

      if (nearbyPPE.length < 2) { // Require at least 2 PPE items
        alerts.push({
          type: 'ppe_violation',
          severity: 'high',
          description: 'Worker detected without complete PPE',
          confidence: obj.confidence,
          location: obj.bbox,
          timestamp: obj.timestamp || 0
        });
      }
    }

    // Check for unsafe proximity to equipment
    if (obj.category === 'construction_worker') {
      const nearbyEquipment = analysis.objects.filter((item: any) => 
        ['asphalt_paver', 'road_roller', 'excavator', 'bulldozer'].includes(item.category) &&
        isUnsafeProximity(obj.bbox, item.bbox)
      );

      if (nearbyEquipment.length > 0) {
        alerts.push({
          type: 'unsafe_behavior',
          severity: 'medium',
          description: 'Worker too close to moving equipment',
          confidence: obj.confidence,
          location: obj.bbox,
          timestamp: obj.timestamp || 0
        });
      }
    }
  }

  return alerts;
}

function calculateComplianceScore(analysis: any): number {
  if (!analysis || !analysis.objects) return 0;

  const workers = analysis.objects.filter((obj: any) => obj.category === 'construction_worker');
  const ppeItems = analysis.objects.filter((obj: any) => 
    ['hard_hat', 'safety_vest', 'safety_boots'].includes(obj.category)
  );

  if (workers.length === 0) return 100; // No workers, perfect compliance

  const ppeCompliance = Math.min(100, (ppeItems.length / (workers.length * 3)) * 100);
  return Math.round(ppeCompliance);
}

function isNearby(bbox1: any, bbox2: any): boolean {
  const distance = Math.sqrt(
    Math.pow(bbox1.x - bbox2.x, 2) + Math.pow(bbox1.y - bbox2.y, 2)
  );
  return distance < 0.2; // Within 20% of frame
}

function isUnsafeProximity(workerBbox: any, equipmentBbox: any): boolean {
  const distance = Math.sqrt(
    Math.pow(workerBbox.x - equipmentBbox.x, 2) + Math.pow(workerBbox.y - equipmentBbox.y, 2)
  );
  return distance < 0.15; // Within 15% of frame (unsafe)
}

export default router;