#!/usr/bin/env python3
"""
Create a demo construction video for testing NVIDIA VSS integration
This script generates a sample video with construction site elements
"""

import cv2
import numpy as np
import os
from datetime import datetime

def create_construction_demo_video():
    """Create a demo video showing construction site activities"""
    
    # Video parameters
    width, height = 1280, 720
    fps = 30
    duration = 30  # 30 seconds
    total_frames = fps * duration
    
    # Create video writer
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    video_path = '/workspace/AsphaltTracker/demo-videos/construction_site_demo.mp4'
    out = cv2.VideoWriter(video_path, fourcc, fps, (width, height))
    
    print(f"🎬 Creating demo construction video: {video_path}")
    
    for frame_num in range(total_frames):
        # Create base frame (construction site background)
        frame = np.ones((height, width, 3), dtype=np.uint8) * 50  # Dark background
        
        # Add road/asphalt area
        cv2.rectangle(frame, (0, height//2), (width, height), (60, 60, 60), -1)
        
        # Add construction equipment (moving asphalt paver)
        paver_x = int((frame_num / total_frames) * width * 0.8)
        paver_y = height//2 - 100
        cv2.rectangle(frame, (paver_x, paver_y), (paver_x + 200, paver_y + 80), (0, 100, 200), -1)
        cv2.putText(frame, "PAVER", (paver_x + 50, paver_y + 50), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        
        # Add workers (some with PPE, some without)
        workers = [
            {"x": 300, "y": height//2 + 50, "has_helmet": True, "has_vest": True},
            {"x": 500, "y": height//2 + 30, "has_helmet": False, "has_vest": True},  # Safety violation
            {"x": 700, "y": height//2 + 40, "has_helmet": True, "has_vest": False}, # Safety violation
            {"x": 900, "y": height//2 + 60, "has_helmet": True, "has_vest": True},
        ]
        
        for i, worker in enumerate(workers):
            # Worker body
            cv2.circle(frame, (worker["x"], worker["y"]), 15, (200, 150, 100), -1)
            
            # Safety vest (if present)
            if worker["has_vest"]:
                cv2.rectangle(frame, (worker["x"]-10, worker["y"]+5), (worker["x"]+10, worker["y"]+25), (0, 255, 255), -1)
            
            # Hard hat (if present)
            if worker["has_helmet"]:
                cv2.circle(frame, (worker["x"], worker["y"]-20), 8, (255, 255, 0), -1)
            
            # Worker movement
            if frame_num % 60 < 30:  # Move workers periodically
                worker["x"] += 2
        
        # Add safety cones
        cone_positions = [100, 250, 400, 600, 800, 1000]
        for cone_x in cone_positions:
            cv2.circle(frame, (cone_x, height//2 + 80), 10, (0, 165, 255), -1)
        
        # Add timestamp and info overlay
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cv2.putText(frame, f"CAM_001 - {timestamp}", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(frame, "Construction Site - Zone A", (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
        
        # Add safety alerts for frames with violations
        if frame_num > fps * 10:  # After 10 seconds, show safety alerts
            if not workers[1]["has_helmet"]:
                cv2.putText(frame, "ALERT: Worker without helmet!", (10, height - 60), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
            if not workers[2]["has_vest"]:
                cv2.putText(frame, "ALERT: Worker without safety vest!", (10, height - 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
        
        # Progress indicator
        progress = int((frame_num / total_frames) * 100)
        if frame_num % 30 == 0:  # Print every second
            print(f"📹 Progress: {progress}% ({frame_num}/{total_frames} frames)")
        
        out.write(frame)
    
    out.release()
    print(f"✅ Demo video created successfully: {video_path}")
    print(f"📊 Video specs: {width}x{height}, {fps}fps, {duration}s duration")
    return video_path

if __name__ == "__main__":
    create_construction_demo_video()