// NVIDIA VSS (Video Search and Summarization) Service
// Real API integration with NVIDIA's VSS platform

import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

interface VSSConfig {
  apiKey: string;
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
}

interface VideoAnalysisRequest {
  videoPath?: string;
  videoUrl?: string;
  frames?: string[];
  prompt?: string;
  confidence?: number;
  analysisTypes?: string[];
}

interface VideoAnalysisResult {
  success: boolean;
  jobId?: string;
  analysis?: any;
  objects?: any[];
  summary?: string;
  confidence?: number;
  processingTime?: number;
  error?: string;
}

interface SearchRequest {
  query: string;
  videoIds?: string[];
  timeRange?: {
    start: string;
    end: string;
  };
  confidence?: number;
  maxResults?: number;
}

interface SearchResult {
  success: boolean;
  results?: Array<{
    videoId: string;
    timestamp: number;
    relevanceScore: number;
    description: string;
    thumbnailUrl?: string;
  }>;
  error?: string;
}

export class NvidiaVSSService {
  private client: AxiosInstance;
  private config: VSSConfig;

  constructor(config: VSSConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for retry logic
    this.setupRetryInterceptor();
  }

  private setupRetryInterceptor() {
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const config = error.config;
        
        if (!config || !config.retry) {
          config.retry = 0;
        }

        if (config.retry < this.config.retryAttempts) {
          config.retry += 1;
          
          // Exponential backoff
          const delay = Math.pow(2, config.retry) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          
          return this.client(config);
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Analyze video using NVIDIA VILA model
   */
  async analyzeVideoWithVILA(request: VideoAnalysisRequest): Promise<VideoAnalysisResult> {
    try {
      console.log('🤖 Starting NVIDIA VILA video analysis...');

      const formData = new FormData();
      
      // Add video file or URL
      if (request.videoPath && fs.existsSync(request.videoPath)) {
        formData.append('video', fs.createReadStream(request.videoPath));
      } else if (request.videoUrl) {
        formData.append('video_url', request.videoUrl);
      } else if (request.frames && request.frames.length > 0) {
        // For frame-based analysis
        request.frames.forEach((frame, index) => {
          formData.append(`frame_${index}`, frame);
        });
      } else {
        throw new Error('No video source provided');
      }

      // Add analysis parameters
      formData.append('model', 'nvidia/vila');
      formData.append('prompt', request.prompt || 'Analyze this construction site video for equipment, workers, safety compliance, and activities');
      formData.append('confidence_threshold', (request.confidence || 0.7).toString());
      
      if (request.analysisTypes) {
        formData.append('analysis_types', JSON.stringify(request.analysisTypes));
      }

      const response = await this.client.post('/vlm/analyze', formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        timeout: 120000, // 2 minutes for video processing
      });

      if (response.data.success) {
        console.log('✅ NVIDIA VILA analysis completed successfully');
        return {
          success: true,
          jobId: response.data.job_id,
          analysis: response.data.analysis,
          objects: response.data.objects || [],
          confidence: response.data.confidence,
          processingTime: response.data.processing_time,
        };
      } else {
        throw new Error(response.data.error || 'Analysis failed');
      }

    } catch (error) {
      console.error('❌ NVIDIA VILA analysis failed:', error);
      return {
        success: false,
        error: error.message || 'Unknown error occurred',
      };
    }
  }

  /**
   * Generate text summary using Llama model
   */
  async generateSummaryWithLlama(prompt: string, context?: any): Promise<{ success: boolean; text?: string; error?: string }> {
    try {
      console.log('🦙 Generating summary with Llama model...');

      const response = await this.client.post('/chat/completions', {
        model: 'meta/llama-3.1-70b-instruct',
        messages: [
          {
            role: 'system',
            content: 'You are an expert construction site analyst. Provide clear, concise summaries of video analysis results focusing on safety, progress, and compliance.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.2,
        context: context
      });

      if (response.data.choices && response.data.choices.length > 0) {
        console.log('✅ Llama summary generated successfully');
        return {
          success: true,
          text: response.data.choices[0].message.content,
        };
      } else {
        throw new Error('No response generated');
      }

    } catch (error) {
      console.error('❌ Llama summary generation failed:', error);
      return {
        success: false,
        error: error.message || 'Summary generation failed',
      };
    }
  }

  /**
   * Create embeddings for semantic search
   */
  async createEmbeddings(text: string): Promise<{ success: boolean; embeddings?: number[]; error?: string }> {
    try {
      console.log('🔗 Creating embeddings for semantic search...');

      const response = await this.client.post('/embeddings', {
        model: 'nvidia/llama-3_2-nv-embedqa-1b-v2',
        input: text,
      });

      if (response.data.data && response.data.data.length > 0) {
        console.log('✅ Embeddings created successfully');
        return {
          success: true,
          embeddings: response.data.data[0].embedding,
        };
      } else {
        throw new Error('No embeddings generated');
      }

    } catch (error) {
      console.error('❌ Embedding creation failed:', error);
      return {
        success: false,
        error: error.message || 'Embedding creation failed',
      };
    }
  }

  /**
   * Transcribe audio using NVIDIA ASR
   */
  async transcribeAudio(audioPath: string): Promise<{ success: boolean; transcript?: string; confidence?: number; error?: string }> {
    try {
      console.log('🎤 Transcribing audio with NVIDIA ASR...');

      const formData = new FormData();
      formData.append('audio', fs.createReadStream(audioPath));
      formData.append('model', 'nvidia/parakeet-ctc-0_6b-asr');
      formData.append('language', 'en-US');

      const response = await this.client.post('/asr/transcribe', formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      });

      if (response.data.success) {
        console.log('✅ Audio transcription completed successfully');
        return {
          success: true,
          transcript: response.data.transcript,
          confidence: response.data.confidence,
        };
      } else {
        throw new Error(response.data.error || 'Transcription failed');
      }

    } catch (error) {
      console.error('❌ Audio transcription failed:', error);
      return {
        success: false,
        error: error.message || 'Transcription failed',
      };
    }
  }

  /**
   * Perform semantic search across video content
   */
  async searchVideos(request: SearchRequest): Promise<SearchResult> {
    try {
      console.log('🔍 Performing semantic video search...');

      const response = await this.client.post('/search', {
        query: request.query,
        video_ids: request.videoIds,
        time_range: request.timeRange,
        confidence_threshold: request.confidence || 0.7,
        max_results: request.maxResults || 10,
        rerank: true,
        model: 'nvidia/llama-3_2-nv-rerankqa-1b-v2'
      });

      if (response.data.success) {
        console.log('✅ Video search completed successfully');
        return {
          success: true,
          results: response.data.results.map((result: any) => ({
            videoId: result.video_id,
            timestamp: result.timestamp,
            relevanceScore: result.relevance_score,
            description: result.description,
            thumbnailUrl: result.thumbnail_url,
          })),
        };
      } else {
        throw new Error(response.data.error || 'Search failed');
      }

    } catch (error) {
      console.error('❌ Video search failed:', error);
      return {
        success: false,
        error: error.message || 'Search failed',
      };
    }
  }

  /**
   * Get analysis job status
   */
  async getJobStatus(jobId: string): Promise<{ success: boolean; status?: string; result?: any; error?: string }> {
    try {
      const response = await this.client.get(`/jobs/${jobId}/status`);
      
      return {
        success: true,
        status: response.data.status,
        result: response.data.result,
      };

    } catch (error) {
      console.error('❌ Failed to get job status:', error);
      return {
        success: false,
        error: error.message || 'Failed to get job status',
      };
    }
  }

  /**
   * Process video for real-time safety monitoring
   */
  async processSafetyMonitoring(videoPath: string): Promise<VideoAnalysisResult> {
    try {
      console.log('🛡️ Processing video for safety monitoring...');

      const safetyPrompt = `
        Analyze this construction site video for safety compliance. Focus on:
        1. Personal Protective Equipment (PPE) compliance - hard hats, safety vests, boots
        2. Worker behavior and proximity to equipment
        3. Safety zone violations
        4. Equipment operation safety
        5. Potential hazards or unsafe conditions
        
        Provide detailed analysis with confidence scores and specific locations/timestamps.
      `;

      const result = await this.analyzeVideoWithVILA({
        videoPath,
        prompt: safetyPrompt,
        confidence: 0.8,
        analysisTypes: ['safety_compliance', 'ppe_detection', 'behavior_analysis']
      });

      if (result.success && result.analysis) {
        // Generate safety summary
        const summaryResult = await this.generateSummaryWithLlama(
          `Based on this safety analysis: ${JSON.stringify(result.analysis)}, provide a concise safety compliance summary with recommendations.`,
          result.analysis
        );

        if (summaryResult.success) {
          result.summary = summaryResult.text;
        }
      }

      return result;

    } catch (error) {
      console.error('❌ Safety monitoring processing failed:', error);
      return {
        success: false,
        error: error.message || 'Safety monitoring failed',
      };
    }
  }

  /**
   * Health check for NVIDIA VSS service
   */
  async healthCheck(): Promise<{ success: boolean; status?: string; error?: string }> {
    try {
      const response = await this.client.get('/health');
      return {
        success: true,
        status: response.data.status || 'healthy',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Health check failed',
      };
    }
  }
}

// Create singleton instance
const vssConfig: VSSConfig = {
  apiKey: process.env.NVIDIA_API_KEY || '',
  baseUrl: process.env.NVIDIA_VSS_BASE_URL || 'https://api.nvidia.com/v1',
  timeout: parseInt(process.env.NVIDIA_VSS_TIMEOUT || '30000'),
  retryAttempts: parseInt(process.env.NVIDIA_VSS_RETRY_ATTEMPTS || '3'),
};

export const nvidiaVSSService = new NvidiaVSSService(vssConfig);
export default nvidiaVSSService;