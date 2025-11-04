# JSON Export Format Guide for VEO3

## Overview
The JSON export system provides structured, machine-readable data optimized for VEO3 Flow video generation. It includes technical specifications, character consistency data, scene continuity, and production statistics.

---

## Export Format Structure

### Top-Level Structure
```json
{
  "episode": { ... },
  "production_status": { ... },
  "characters": [ ... ],
  "scenes": [ ... ],
  "export_metadata": { ... }
}
```

---

## 1. Episode Information

```json
{
  "episode": {
    "title": "The Glowing Vial Adventure",
    "total_scenes": 12,
    "acts": 3,
    "total_duration_seconds": 96,
    "total_duration_formatted": "1m 36s"
  }
}
```

**Fields:**
- `title`: Episode title
- `total_scenes`: Total number of scenes across all acts
- `acts`: Number of acts in episode
- `total_duration_seconds`: Sum of all scene durations
- `total_duration_formatted`: Human-readable duration

---

## 2. Production Status

```json
{
  "production_status": {
    "scenes_with_continuity": 11,
    "scenes_with_ending_state": 12,
    "veo3_extend_ready_count": 12,
    "videos_generated": 8,
    "storyboards_generated": 12,
    "completion_percentage": 67
  }
}
```

**Fields:**
- `scenes_with_continuity`: Scenes that have previous scene context
- `scenes_with_ending_state`: Scenes with ending state for next scene
- `veo3_extend_ready_count`: Scenes ready for VEO3 extend feature
- `videos_generated`: Number of scenes with generated videos
- `storyboards_generated`: Number of scenes with storyboard images
- `completion_percentage`: Percentage of scenes with generated videos

**Use Case:** Track production progress and identify which scenes are ready for VEO3 generation.

---

## 3. Characters Array

```json
{
  "characters": [
    {
      "character_id": "CHARACTER_ELARA_001",
      "name": "Elara",
      "species": "Human",
      "age": "23",
      
      "appearance": {
        "height": "5'6\"",
        "height_cm": 168,
        "skin_tone": "Fair porcelain with sun-kissed tan",
        "skin_tone_hex": "#F5E6D3",
        "eyes": "Striking amber with subtle glow",
        "eye_color_hex": "#FFBF00",
        "hair": "Long silver hair intricately braided",
        "hair_color_hex": "#E8E8E8",
        "build": "Lean, athletic",
        "distinguishing_marks": "Small scar above left eyebrow"
      },
      
      "attire": {
        "primary_outfit": "Dark brown leather armor vest over forest-green tunic",
        "accessories": "Brown leather bracers, weathered boots, belt with pouches",
        "color_palette": "Dark brown, forest green, weathered brown",
        "color_hex_codes": ["#3E2723", "#2E7D32", "#4E342E"]
      },
      
      "voice_profile": {
        "voice_id": "ELARA_ALTO_001",
        "pitch": "Medium (Alto range)",
        "fundamental_frequency": "200Hz (190-215Hz range)",
        "timbre": "Warm, clear, authentic",
        "texture": "Spoken dialogue, natural",
        "pace": "Natural conversational pace"
      },
      
      "movement": {
        "gait": "Graceful, nimble, silent like a trained hunter",
        "signature_gesture": "Touches left eyebrow scar when thinking"
      },
      
      "character_sheet_image": "data:image/png;base64,..." or null
    }
  ]
}
```

**Key Features:**
- `character_id`: Unique identifier used across all scenes
- **Hex codes** for all colors (skin, eyes, hair, outfit)
- `height_cm`: Metric measurement for precision
- `voice_profile`: Complete voice specifications for dialogue scenes
- Auto-enriched with hex codes from text descriptions

**Use Case:** Maintain exact character appearance consistency across all VEO3 generated videos.

---

## 4. Scenes Array

```json
{
  "scenes": [
    {
      "scene_number": 1,
      "act_number": 1,
      "act_title": "The Discovery",
      "scene_title": "The Glowing Vial",
      "duration": 8,
      
      "video_specs": {
        "ratio": "16:9",
        "duration_seconds": 8,
        "style": "Photorealistic, cinematic fantasy",
        "color_palette_hex": ["#2E7D32", "#FFA726", "#64B5F6", "#8D6E63"],
        "lighting_kelvin": [5000, 3200],
        "negative_prompt": "Modern objects, technology, urban elements, harsh shadows"
      },
      
      "prompt": "RATIO: 16:9\nDURATION: 8 seconds\n\n=== VISUAL CONSISTENCY LOCK ===\n...",
      
      "continuity_note": "Elara has obtained the life-giving water...",
      
      "previous_scene_ending": null,
      
      "ending_state": {
        "visual_state": "Elara standing alert, 30° left angle, hand moving to weapon",
        "audio_state": "Background -30dB, rustling sound starting at left",
        "emotional_state": "Alert, cautious, sensing hidden presence",
        "timestamp": 8
      },
      
      "veo3_extend_ready": true,
      
      "storyboard_image": "data:image/png;base64,..." or null,
      "video_uri": "gs://bucket/video.mp4" or null,
      "video_generated": false
    }
  ]
}
```

**Scene Fields:**

### Video Specs (Parsed from Prompt)
- `ratio`: Aspect ratio (default "16:9")
- `duration_seconds`: Scene length
- `style`: Visual style description
- `color_palette_hex`: Array of hex codes extracted from prompt
- `lighting_kelvin`: Array of Kelvin temperatures (e.g., [5000, 3200])
- `negative_prompt`: What to avoid in generation

### Continuity System
- `previous_scene_ending`: How previous scene ended (for scene-to-scene flow)
  - `visual_state`: Character positions, camera angle, frame composition
  - `audio_state`: Sound levels in dB, active sounds
  - `emotional_state`: Character feelings/intentions
  - `timestamp`: Duration of previous scene
  
- `ending_state`: How this scene ends (passed to next scene)
  - Same structure as `previous_scene_ending`

### VEO3 Integration
- `veo3_extend_ready`: Boolean flag indicating if scene has ending state for extends
- `prompt`: Full detailed VEO3 prompt with all specifications
- `storyboard_image`: Base64 encoded image or null
- `video_uri`: URI to generated video or null
- `video_generated`: Boolean flag

**Use Case:**
- Use `prompt` for VEO3 video generation
- Use `video_specs` for generation parameters
- Use `previous_scene_ending` from previous scene as context for VEO3 "extend scene"
- Use `ending_state` to prepare next scene opening

---

## 5. Export Metadata

```json
{
  "export_metadata": {
    "format_version": "1.0",
    "export_date": "2025-11-01T04:43:00.000Z",
    "optimized_for": "VEO3 Flow",
    "features": [
      "hex_color_precision",
      "scene_continuity",
      "character_consistency",
      "technical_specifications",
      "frame_accurate_timing",
      "veo3_extend_support",
      "parsed_video_specs"
    ],
    "usage_instructions": {
      "individual_scenes": "Each scene in 'scenes' array can be used independently in VEO3",
      "extend_scene": "Use 'ending_state' from previous scene as context for next scene",
      "character_consistency": "Use 'character_id' and hex codes to maintain appearance",
      "video_generation": "Use 'prompt' field for VEO3 generation, 'video_specs' for configuration"
    }
  }
}
```

---

## Use Cases

### 1. Generate Individual Scene in VEO3
```javascript
const scene = jsonData.scenes[0];
const veo3Request = {
  prompt: scene.prompt,
  ratio: scene.video_specs.ratio,
  duration: scene.video_specs.duration_seconds,
  negative_prompt: scene.video_specs.negative_prompt
};
```

### 2. Extend Previous Scene
```javascript
const previousScene = jsonData.scenes[0];
const currentScene = jsonData.scenes[1];

const veo3Request = {
  prompt: currentScene.prompt,
  context: {
    previous_ending: previousScene.ending_state.visual_state,
    previous_audio: previousScene.ending_state.audio_state,
    previous_emotional: previousScene.ending_state.emotional_state
  }
};
```

### 3. Maintain Character Consistency
```javascript
const character = jsonData.characters.find(c => c.character_id === "CHARACTER_ELARA_001");

// Use in prompt or as reference
const characterSpec = `
  Character: ${character.name}
  Skin: ${character.appearance.skin_tone_hex}
  Eyes: ${character.appearance.eye_color_hex}
  Hair: ${character.appearance.hair_color_hex}
  Outfit: ${character.attire.color_hex_codes.join(', ')}
`;
```

### 4. Track Production Progress
```javascript
const status = jsonData.production_status;
console.log(`Completion: ${status.completion_percentage}%`);
console.log(`VEO3 Extend Ready: ${status.veo3_extend_ready_count}/${jsonData.episode.total_scenes}`);
```

### 5. Batch Video Generation
```javascript
const scenesToGenerate = jsonData.scenes.filter(s => !s.video_generated);

for (const scene of scenesToGenerate) {
  await generateVEO3Video({
    prompt: scene.prompt,
    specs: scene.video_specs,
    previousContext: scene.previous_scene_ending
  });
}
```

---

## Single Scene Export Format

For individual scene exports (future feature):

```json
{
  "scene_info": {
    "scene_number": 5,
    "act_number": 2,
    "act_title": "The Confrontation",
    "scene_title": "Meeting the Rival",
    "duration": 10
  },
  
  "video_specs": { ... },
  "veo3_prompt": "...",
  
  "continuity": {
    "note": "...",
    "previous_scene_ending": { ... },
    "current_scene_ending": { ... },
    "extend_ready": true
  },
  
  "characters_in_scene": [
    {
      "character_id": "CHARACTER_ELARA_001",
      "name": "Elara",
      "appearance": {
        "skin_tone_hex": "#F5E6D3",
        "eye_color_hex": "#FFBF00",
        "hair_color_hex": "#E8E8E8",
        "outfit_color_hex_codes": ["#3E2723", "#2E7D32"]
      },
      "voice_profile": { ... }
    }
  ],
  
  "assets": {
    "storyboard_image": "...",
    "video_uri": "...",
    "video_generated": true
  }
}
```

---

## Benefits

### 1. **Machine-Readable Format**
- Easy to parse programmatically
- Integrate with VEO3 Flow APIs
- Automate video generation pipelines

### 2. **Complete Context**
- All technical specs in one place
- Character consistency data included
- Scene-to-scene continuity preserved

### 3. **Production Tracking**
- Monitor completion status
- Identify scenes needing generation
- Track VEO3 extend readiness

### 4. **Flexible Usage**
- Generate scenes individually
- Batch process entire episode
- Extend scenes seamlessly
- Maintain character consistency

### 5. **Version Control Ready**
- JSON format works well with git
- Track changes over time
- Collaborate with team

---

## Export Buttons in UI

**Export TXT**: Human-readable format with all scene prompts  
**Export JSON**: Structured data format (this document)  

Both exports include full VEO3 optimization data.

---

## Technical Notes

- **Hex Codes**: All colors are auto-enriched with hex codes
- **Timestamps**: All durations in seconds
- **Base64 Images**: Include `data:image/png;base64,` prefix
- **Character IDs**: Auto-generated in format `CHARACTER_[NAME]_001`
- **Kelvin Values**: Extracted from prompts (e.g., "5000K" → 5000)
- **Scene Continuity**: First scene has `previous_scene_ending: null`

---

## Example Workflow

1. **Generate Story** → Complete all scenes
2. **Click "Export JSON"** → Download `[Title]_VEO3_Data.json`
3. **Load JSON** → Parse with your VEO3 integration
4. **Generate Videos** → Use scene prompts and specs
5. **Use Extend Feature** → Pass `ending_state` as context
6. **Track Progress** → Monitor `production_status`

---

## Future Enhancements (Potential)

- Per-scene JSON export buttons
- Video generation status updates in JSON
- API integration for automated exports
- Real-time JSON sync during generation
- Character reference image exports
- Scene dependency graphs

---

**Format Version:** 1.0  
**Optimized For:** VEO3 Flow  
**Last Updated:** 2025-11-01
