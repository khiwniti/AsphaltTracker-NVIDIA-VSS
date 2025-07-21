// NVIDIA VSS Functions
// Integration functions for NVIDIA Video Search and Summarization API

import { FunctionDefinition } from "@restackio/ai";
import { nvidiaVSSService } from "../../server/services/nvidia-vss-service.js";

export const nvidiaVSSFunctions: FunctionDefinition[] = [
  {
    name: "analyzeVideoWithVILA",
    description: "Analyze video using NVIDIA VILA model for object detection and scene understanding",
    handler: async (input: {
      videoPath?: string;
      frames?: string[];
      prompt?: string;
      confidence?: number;
    }) => {
      console.log(`🤖 Analyzing video with NVIDIA VILA`);
      
      try {
        // Use real NVIDIA VSS service
        const response = await nvidiaVSSService.analyzeVideoWithVILA({
          videoPath: input.videoPath,
          frames: input.frames,
          prompt: input.prompt || "Analyze this construction site video for equipment, workers, and activities",
          confidence: input.confidence || 0.7
        });

        if (response.success) {
          return {
            success: true,
            analysis: response.analysis,
            objects: response.objects,
            confidence: response.confidence,
            processingTime: response.processingTime,
            model: "nvidia/vila"
          };
        } else {
          throw new Error(response.error || 'VILA analysis failed');
        }

      } catch (error) {
        console.error(`❌ NVIDIA VILA analysis failed:`, error);
        return {
          success: false,
          error: error.message,
          model: "nvidia/vila"
        };
      }
    }
  },

  {
    name: "generateTextWithLlama",
    description: "Generate text using Llama model for summaries and descriptions",
    handler: async (input: {
      prompt: string;
      context?: any;
      maxTokens?: number;
      temperature?: number;
    }) => {
      console.log(`🦙 Generating text with Llama model`);
      
      try {
        // Use real NVIDIA VSS service
        const response = await nvidiaVSSService.generateSummaryWithLlama(
          input.prompt,
          input.context
        );

        if (response.success) {
          return {
            success: true,
            text: response.text,
            model: "meta/llama-3.1-70b-instruct"
          };
        } else {
          throw new Error(response.error || 'Llama text generation failed');
        }

      } catch (error) {
        console.error(`❌ Llama text generation failed:`, error);
        return {
          success: false,
          error: error.message,
          model: "meta/llama-3.1-70b-instruct"
        };
      }
    }
  },

  {
    name: "createEmbeddings",
    description: "Create embeddings for semantic search using NVIDIA embedding model",
    handler: async (input: {
      text: string;
      model?: string;
    }) => {
      console.log(`🔗 Creating embeddings for semantic search`);
      
      try {
        // Use real NVIDIA VSS service
        const response = await nvidiaVSSService.createEmbeddings(input.text);

        if (response.success) {
          return {
            success: true,
            embeddings: response.embeddings,
            dimensions: response.embeddings?.length || 1024,
            model: input.model || "nvidia/llama-3_2-nv-embedqa-1b-v2"
          };
        } else {
          throw new Error(response.error || 'Embedding creation failed');
        }

      } catch (error) {
        console.error(`❌ Embedding creation failed:`, error);
        return {
          success: false,
          error: error.message,
          model: input.model || "nvidia/llama-3_2-nv-embedqa-1b-v2"
        };
      }
    }
  },

  {
    name: "transcribeAudio",
    description: "Transcribe audio using NVIDIA ASR model",
    handler: async (input: {
      audioPath?: string;
      audioData?: string;
      language?: string;
    }) => {
      console.log(`🎤 Transcribing audio with NVIDIA ASR`);
      
      try {
        if (!input.audioPath) {
          throw new Error('Audio path is required for transcription');
        }

        // Use real NVIDIA VSS service
        const response = await nvidiaVSSService.transcribeAudio(input.audioPath);

        if (response.success) {
          return {
            success: true,
            transcript: response.transcript,
            confidence: response.confidence,
            model: "nvidia/parakeet-ctc-0_6b-asr"
          };
        } else {
          throw new Error(response.error || 'Audio transcription failed');
        }

      } catch (error) {
        console.error(`❌ Audio transcription failed:`, error);
        return {
          success: false,
          error: error.message,
          model: "nvidia/parakeet-ctc-0_6b-asr"
        };
      }
    }
  },

  {
    name: "performSemanticSearch",
    description: "Perform semantic search using NVIDIA reranking model",
    handler: async (input: {
      query: string;
      documents?: string[];
      videoIds?: string[];
      topK?: number;
    }) => {
      console.log(`🔍 Performing semantic search with reranking`);
      
      try {
        // Use real NVIDIA VSS service
        const response = await nvidiaVSSService.searchVideos({
          query: input.query,
          videoIds: input.videoIds,
          maxResults: input.topK || 10
        });

        if (response.success) {
          return {
            success: true,
            results: response.results,
            model: "nvidia/llama-3_2-nv-rerankqa-1b-v2"
          };
        } else {
          throw new Error(response.error || 'Semantic search failed');
        }

      } catch (error) {
        console.error(`❌ Semantic search failed:`, error);
        return {
          success: false,
          error: error.message,
          model: "nvidia/llama-3_2-nv-rerankqa-1b-v2"
        };
      }
    }
  },

  {
    name: "processSafetyMonitoring",
    description: "Process video for real-time safety monitoring and compliance checking",
    handler: async (input: {
      videoPath: string;
      analysisTypes?: string[];
    }) => {
      console.log(`🛡️ Processing video for safety monitoring`);
      
      try {
        // Use real NVIDIA VSS service for safety monitoring
        const response = await nvidiaVSSService.processSafetyMonitoring(input.videoPath);

        if (response.success) {
          return {
            success: true,
            analysis: response.analysis,
            objects: response.objects,
            summary: response.summary,
            confidence: response.confidence,
            processingTime: response.processingTime,
            model: "nvidia/vila"
          };
        } else {
          throw new Error(response.error || 'Safety monitoring failed');
        }

      } catch (error) {
        console.error(`❌ Safety monitoring failed:`, error);
        return {
          success: false,
          error: error.message,
          model: "nvidia/vila"
        };
      }
    }
  }
];
