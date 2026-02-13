from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import os
import re
from typing import Optional, Dict
import isodate
from dotenv import load_dotenv

load_dotenv()

class YouTubeService:
    def __init__(self):
        api_key = os.getenv("YOUTUBE_API_KEY")
        if not api_key:
            raise ValueError("YOUTUBE_API_KEY no encontrada en .env")
        self.youtube = build('youtube', 'v3', developerKey=api_key)
    
    def extract_video_id(self, url: str) -> str:
        """Extrae video ID de cualquier URL de YouTube"""
        patterns = [
            r'(?:youtube\.com\/watch\?v=)([^&\n?#]+)',
            r'(?:youtu\.be\/)([^&\n?#]+)',
            r'(?:youtube\.com\/embed\/)([^&\n?#]+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return url
    
    def _format_duration(self, duration_iso: str) -> str:
        """
        Convierte duración ISO 8601 a formato legible
        PT35S -> "0:35"
        PT5M20S -> "5:20"
        PT1H30M15S -> "1:30:15"
        """
        duration_td = isodate.parse_duration(duration_iso)
        total_seconds = int(duration_td.total_seconds())
        
        hours = total_seconds // 3600
        minutes = (total_seconds % 3600) // 60
        seconds = total_seconds % 60
        
        if hours > 0:
            return f"{hours}:{minutes:02d}:{seconds:02d}"
        else:
            return f"{minutes}:{seconds:02d}"
    
    def _clean_description(self, description: str) -> str:
        """
        Limpia la descripción y la corta en el primer punto.
        Esto se usa para videos destacados que necesitan más contexto.
        
        Args:
            description: Texto completo de la descripción de YouTube
            
        Returns:
            Descripción hasta el primer punto (primera oración completa)
        """
        if not description:
            return ""
        
        match = re.search(r'^(.*?\.)(?:\s|\n|$)', description, re.DOTALL)
        
        if match:
            return match.group(1).strip()
        
        return description[:300].strip()
    
    def get_video_metadata(self, youtube_url: str) -> Optional[Dict]:
        """
        Obtiene metadata del video desde YouTube API
        
        Returns:
            Dict con:
            - video_id: ID del video
            - title: Título completo
            - description: Descripción limpia (hasta el primer punto)
            - thumbnail_url: URL de thumbnail en mejor calidad
            - duration: Duración formateada (MM:SS o HH:MM:SS)
        """
        try:
            video_id = self.extract_video_id(youtube_url)
            
            request = self.youtube.videos().list(
                part='snippet,contentDetails',
                id=video_id
            )
            response = request.execute()
            
            if not response['items']:
                return None
            
            video = response['items'][0]
            snippet = video['snippet']
            content = video['contentDetails']
            
            duration_formatted = self._format_duration(content['duration'])
            
            thumbnails = snippet['thumbnails']
            thumbnail_url = (
                thumbnails.get('maxres', {}).get('url') or
                thumbnails.get('high', {}).get('url') or
                thumbnails.get('medium', {}).get('url') or
                thumbnails.get('default', {}).get('url')
            )
            
            raw_description = snippet.get('description', '') or ''
            description = self._clean_description(raw_description)
            
            return {
                'video_id': video_id,
                'title': snippet['title'],
                'description': description,  
                'thumbnail_url': thumbnail_url,
                'duration': duration_formatted,  
            }
            
        except HttpError as e:
            print(f"Error YouTube API: {e}")
            return None
        except Exception as e:
            print(f"Error general: {e}")
            return None

# Instancia global
youtube_service = YouTubeService()