import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Upload, Play, Search, FileVideo, Clock, AlertCircle, CheckCircle } from "lucide-react";

interface VideoAnalysis {
  id: string;
  filename: string;
  uploadTime: string;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  duration?: number;
  summary?: string;
  tags?: string[];
  progress?: number;
  thumbnail?: string;
}

export default function VideoAnalytics() {
  const [videos, setVideos] = useState<VideoAnalysis[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<VideoAnalysis | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, []);

  const handleFiles = (files: File[]) => {
    files.forEach(file => {
      if (file.type.startsWith('video/')) {
        const newVideo: VideoAnalysis = {
          id: Date.now().toString() + Math.random(),
          filename: file.name,
          uploadTime: new Date().toISOString(),
          status: 'uploading',
          progress: 0
        };
        
        setVideos(prev => [...prev, newVideo]);
        
        // Process with NVIDIA VSS
        processVideoWithNVIDIA(newVideo.id, file);
      }
    });
  };

  const processVideoWithNVIDIA = async (videoId: string, file: File) => {
    try {
      // Update status to uploading
      setVideos(prev => prev.map(video => 
        video.id === videoId ? { ...video, status: 'uploading', progress: 0 } : video
      ));

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('video', file);
      formData.append('prompt', 'Analyze this security footage for personnel activity, access compliance, restricted area breaches, and contractor work verification. Provide detailed insights about unauthorized access, PPE compliance, and work order progress.');
      formData.append('confidence', '0.8');
      formData.append('analysisTypes', JSON.stringify(['object_detection', 'safety_analysis', 'activity_recognition']));

      // Simulate upload progress
      const uploadInterval = setInterval(() => {
        setVideos(prev => prev.map(video => {
          if (video.id === videoId && video.status === 'uploading') {
            const newProgress = Math.min((video.progress || 0) + 15, 90);
            return { ...video, progress: newProgress };
          }
          return video;
        }));
      }, 500);

      // Upload and analyze with NVIDIA VSS
      const response = await fetch('/api/nvidia-vss/analyze', {
        method: 'POST',
        body: formData,
      });

      clearInterval(uploadInterval);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        // Update with analysis results
        setVideos(prev => prev.map(video => 
          video.id === videoId ? {
            ...video,
            status: 'completed',
            progress: 100,
            duration: result.data.processingTime ? Math.round(result.data.processingTime / 1000) : 120,
            summary: generateSummaryFromAnalysis(result.data.analysis),
            tags: extractTagsFromAnalysis(result.data.analysis, result.data.objects),
            analysis: result.data.analysis,
            objects: result.data.objects,
            confidence: result.data.confidence
          } : video
        ));

        console.log('✅ NVIDIA VSS analysis completed:', result.data);
      } else {
        throw new Error(result.error || 'Analysis failed');
      }

    } catch (error) {
      console.error('❌ NVIDIA VSS analysis failed:', error);
      
      // Update status to error
      setVideos(prev => prev.map(video => 
        video.id === videoId ? {
          ...video,
          status: 'error',
          progress: 0,
          summary: `Analysis failed: ${error.message}`
        } : video
      ));
    }
  };

  const generateSummaryFromAnalysis = (analysis: any): string => {
    if (!analysis) {
      return 'Analysis completed but no detailed results available.';
    }

    // Extract key insights from NVIDIA VILA analysis
    const insights = [];
    
    if (analysis.equipment_detected) {
      insights.push(`Equipment detected: ${analysis.equipment_detected.join(', ')}`);
    }
    
    if (analysis.worker_count) {
      insights.push(`${analysis.worker_count} workers observed`);
    }
    
    if (analysis.safety_compliance) {
      insights.push(`Safety compliance: ${analysis.safety_compliance}%`);
    }
    
    if (analysis.activities) {
      insights.push(`Activities: ${analysis.activities.join(', ')}`);
    }

    return insights.length > 0 
      ? `AI Analysis Results: ${insights.join('. ')}.`
      : 'Security footage analyzed with AI-powered threat detection.';
  };

  const extractTagsFromAnalysis = (analysis: any, objects: any[]): string[] => {
    const tags = new Set<string>();
    
    // Add tags based on detected objects
    if (objects) {
      objects.forEach(obj => {
        if (obj.category) {
          tags.add(obj.category.replace('_', ' '));
        }
      });
    }
    
    // Add tags based on analysis
    if (analysis) {
      if (analysis.equipment_detected) {
        analysis.equipment_detected.forEach((equipment: string) => tags.add(equipment));
      }
      
      if (analysis.activities) {
        analysis.activities.forEach((activity: string) => tags.add(activity));
      }
      
      tags.add('ai-analyzed');
      tags.add('security');
    }
    
    return Array.from(tags).slice(0, 8); // Limit to 8 tags
  };

  const getStatusIcon = (status: VideoAnalysis['status']) => {
    switch (status) {
      case 'uploading':
        return <Upload className="h-4 w-4 text-blue-500" />;
      case 'processing':
        return <Play className="h-4 w-4 text-yellow-500" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusColor = (status: VideoAnalysis['status']) => {
    switch (status) {
      case 'uploading':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
    }
  };

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const performNVIDIASearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch('/api/nvidia-vss/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          maxResults: 20,
          confidence: 0.7
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setSearchResults(result.data.results || []);
        console.log('🔍 NVIDIA VSS search completed:', result.data);
      } else {
        throw new Error(result.error || 'Search failed');
      }

    } catch (error) {
      console.error('❌ NVIDIA VSS search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const filteredVideos = videos.filter(video =>
    video.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
    video.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Video Analytics</h1>
        <Badge variant="secondary" className="text-sm">
          AI-Powered Video Analysis
        </Badge>
      </div>

      <Tabs defaultValue="upload" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upload">Upload & Process</TabsTrigger>
          <TabsTrigger value="library">Video Library</TabsTrigger>
          <TabsTrigger value="search">Search & Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileVideo className="h-5 w-5" />
                Upload Videos for Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg mb-2">Drag and drop videos here</p>
                <p className="text-sm text-gray-500 mb-4">or click to select files</p>
                <Input
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={(e) => handleFiles(Array.from(e.target.files || []))}
                  className="hidden"
                  id="video-upload"
                />
                <Button
                  onClick={() => document.getElementById('video-upload')?.click()}
                  variant="outline"
                >
                  Select Videos
                </Button>
              </div>
            </CardContent>
          </Card>

          {videos.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Processing Queue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {videos.slice(-3).map((video) => (
                    <div key={video.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        {getStatusIcon(video.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{video.filename}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(video.uploadTime).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(video.status)}>
                          {video.status}
                        </Badge>
                        {(video.status === 'uploading' || video.status === 'processing') && (
                          <div className="w-24">
                            <Progress value={video.progress || 0} className="h-2" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="library" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Video Library ({videos.filter(v => v.status === 'completed').length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videos.filter(v => v.status === 'completed').map((video) => (
                  <Card key={video.id} className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => setSelectedVideo(video)}>
                    <CardContent className="p-4">
                      <div className="aspect-video bg-gray-100 rounded-lg mb-3 flex items-center justify-center">
                        <FileVideo className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="font-medium truncate mb-2">{video.filename}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <Clock className="h-3 w-3" />
                        {Math.floor((video.duration || 0) / 60)}:{String((video.duration || 0) % 60).padStart(2, '0')}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {video.tags?.slice(0, 3).map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedVideo && (
            <Card>
              <CardHeader>
                <CardTitle>Video Analysis: {selectedVideo.filename}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                    <FileVideo className="h-16 w-16 text-gray-400" />
                  </div>
                  <div>
                    <h3 className="font-medium mb-2">AI Summary</h3>
                    <p className="text-sm text-gray-600">{selectedVideo.summary}</p>
                  </div>
                  <div>
                    <h3 className="font-medium mb-2">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedVideo.tags?.map(tag => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="search" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                AI-Powered Video Search
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Use natural language to search through video content with NVIDIA VSS
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., 'Show me unauthorized access events' or 'Find contractor activity in server room'"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && performNVIDIASearch(searchQuery)}
                    className="flex-1"
                  />
                  <Button 
                    onClick={() => performNVIDIASearch(searchQuery)}
                    disabled={isSearching}
                  >
                    {isSearching ? (
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge 
                    variant="outline" 
                    className="cursor-pointer hover:bg-gray-100"
                    onClick={() => {
                      setSearchQuery("safety violations and PPE compliance");
                      performNVIDIASearch("safety violations and PPE compliance");
                    }}
                  >
                    Safety Violations
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className="cursor-pointer hover:bg-gray-100"
                    onClick={() => {
                      setSearchQuery("unauthorized access and restricted area breach");
                      performNVIDIASearch("unauthorized access and restricted area breach");
                    }}
                  >
                    Access Violations
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className="cursor-pointer hover:bg-gray-100"
                    onClick={() => {
                      setSearchQuery("equipment and machinery operation");
                      performNVIDIASearch("equipment and machinery operation");
                    }}
                  >
                    Equipment Usage
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className="cursor-pointer hover:bg-gray-100"
                    onClick={() => {
                      setSearchQuery("contractor activity and maintenance verification");
                      performNVIDIASearch("contractor activity and maintenance verification");
                    }}
                  >
                    Contractor Activity
                  </Badge>
                </div>
              </div>
              
              <ScrollArea className="h-[400px] mt-4">
                <div className="space-y-3">
                  {isSearching && (
                    <div className="text-center py-8">
                      <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Searching with NVIDIA AI...</p>
                    </div>
                  )}

                  {!isSearching && searchResults.length > 0 && (
                    <>
                      <div className="text-sm text-muted-foreground mb-3">
                        Found {searchResults.length} results for "{searchQuery}"
                      </div>
                      {searchResults.map((result, index) => (
                        <div key={index} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-gray-50">
                          <FileVideo className="h-8 w-8 text-gray-400 mt-1" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium">{result.videoId || `Video ${index + 1}`}</h3>
                              <Badge variant="secondary" className="text-xs">
                                {Math.round(result.relevanceScore * 100)}% match
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{result.description}</p>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {Math.floor(result.timestamp / 60)}:{String(Math.floor(result.timestamp % 60)).padStart(2, '0')}
                              </span>
                              <span>Confidence: {Math.round(result.relevanceScore * 100)}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  )}

                  {!isSearching && searchQuery && searchResults.length === 0 && (
                    <div className="text-center py-8">
                      <Search className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No results found for "{searchQuery}"</p>
                      <p className="text-xs text-muted-foreground mt-1">Try different keywords or upload more videos</p>
                    </div>
                  )}

                  {!isSearching && !searchQuery && (
                    <>
                      <div className="text-sm font-medium mb-3">Local Video Library</div>
                      {filteredVideos.filter(v => v.status === 'completed').map((video) => (
                        <div key={video.id} className="flex items-center gap-4 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                             onClick={() => setSelectedVideo(video)}>
                          <FileVideo className="h-8 w-8 text-gray-400" />
                          <div className="flex-1">
                            <h3 className="font-medium">{video.filename}</h3>
                            <p className="text-sm text-gray-500 line-clamp-2">{video.summary}</p>
                            <div className="flex gap-1 mt-1">
                              {video.tags?.slice(0, 3).map(tag => (
                                <Badge key={tag} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div className="text-sm text-gray-500">
                            {Math.floor((video.duration || 0) / 60)}:{String((video.duration || 0) % 60).padStart(2, '0')}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}