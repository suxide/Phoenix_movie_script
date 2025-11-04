// sceneUtils.ts - Utility functions for VEO3 scene generation

import { Scene, Character, Episode } from '../types';

/**
 * Infer hex codes from text color descriptions
 */
export const inferHexFromColorName = (colorText: string): string | null => {
  const colorMap: { [key: string]: string } = {
    // Common colors
    'black': '#000000',
    'white': '#FFFFFF',
    'gray': '#808080',
    'grey': '#808080',
    'silver': '#C0C0C0',
    
    // Reds
    'red': '#FF0000',
    'crimson': '#DC143C',
    'scarlet': '#FF2400',
    'burgundy': '#800020',
    'maroon': '#800000',
    
    // Blues
    'blue': '#0000FF',
    'navy': '#000080',
    'azure': '#007FFF',
    'cyan': '#00FFFF',
    'teal': '#008080',
    'turquoise': '#40E0D0',
    
    // Greens
    'green': '#008000',
    'emerald': '#50C878',
    'forest green': '#228B22',
    'lime': '#00FF00',
    'olive': '#808000',
    'mint': '#98FF98',
    
    // Yellows
    'yellow': '#FFFF00',
    'gold': '#FFD700',
    'amber': '#FFBF00',
    'cream': '#FFFDD0',
    
    // Oranges
    'orange': '#FFA500',
    'coral': '#FF7F50',
    'peach': '#FFE5B4',
    
    // Purples
    'purple': '#800080',
    'violet': '#8F00FF',
    'lavender': '#E6E6FA',
    'magenta': '#FF00FF',
    
    // Browns
    'brown': '#A52A2A',
    'tan': '#D2B48C',
    'beige': '#F5F5DC',
    'chocolate': '#D2691E',
    
    // Pinks
    'pink': '#FFC0CB',
    'rose': '#FF007F',
    'salmon': '#FA8072',
    
    // Skin tones
    'fair': '#F5E6D3',
    'pale': '#FFF0E1',
    'porcelain': '#F8F8F8',
    'ivory': '#FFFFF0',
    'olive skin': '#C9B876',
    'tan skin': '#D2B48C',
    'bronze': '#CD7F32',
    'dark': '#8B7355',
    'ebony': '#555D50',
  };
  
  const lowerText = colorText.toLowerCase();
  
  // Try exact match first
  for (const [name, hex] of Object.entries(colorMap)) {
    if (lowerText.includes(name)) {
      return hex;
    }
  }
  
  return null;
};

/**
 * Auto-enrich character with hex codes if missing
 */
export const enrichCharacterWithHexCodes = (character: Character): Character => {
  const enriched = { ...character };
  
  // Generate character ID if missing
  if (!enriched.characterId) {
    const nameId = enriched.name.toUpperCase().replace(/\s+/g, '_');
    enriched.characterId = `CHARACTER_${nameId}_001`;
  }
  
  // Enrich physicality
  if (enriched.physicality && !enriched.physicality.skinToneHex) {
    const skinHex = inferHexFromColorName(enriched.physicality.skinToneAndTexture);
    if (skinHex) {
      enriched.physicality = { ...enriched.physicality, skinToneHex: skinHex };
    }
  }
  
  // Enrich head and face
  if (enriched.headAndFace) {
    if (!enriched.headAndFace.eyeColorHex) {
      const eyeHex = inferHexFromColorName(enriched.headAndFace.eyes);
      if (eyeHex) {
        enriched.headAndFace = { ...enriched.headAndFace, eyeColorHex: eyeHex };
      }
    }
    
    if (!enriched.headAndFace.hairColorHex) {
      const hairHex = inferHexFromColorName(enriched.headAndFace.hairStyleAndColor);
      if (hairHex) {
        enriched.headAndFace = { ...enriched.headAndFace, hairColorHex: hairHex };
      }
    }
  }
  
  // Enrich attire
  if (enriched.attire && !enriched.attire.outfitColorHexCodes) {
    const colors = enriched.attire.colorPalette.split(/[,;]/).map(c => c.trim());
    const hexCodes: string[] = [];
    
    for (const color of colors) {
      const hex = inferHexFromColorName(color);
      if (hex) {
        hexCodes.push(hex);
      }
    }
    
    if (hexCodes.length > 0) {
      enriched.attire = { ...enriched.attire, outfitColorHexCodes: hexCodes };
    }
  }
  
  return enriched;
};

/**
 * Export scene scripts for VEO3
 */
export const exportSceneForVEO3 = (scene: Scene, sceneNumber: number): string => {
  let output = `===========================================\n`;
  output += `SCENE ${sceneNumber}: ${scene.title}\n`;
  output += `===========================================\n\n`;
  
  if (scene.duration) {
    output += `Duration: ${scene.duration} seconds\n\n`;
  }
  
  output += `VEO3 PROMPT:\n`;
  output += `${'-'.repeat(50)}\n`;
  output += scene.script;
  output += `\n${'-'.repeat(50)}\n\n`;
  
  if (scene.continuityNote) {
    output += `CONTINUITY NOTE:\n${scene.continuityNote}\n\n`;
  }
  
  if (scene.previousSceneEnding) {
    output += `PREVIOUS SCENE ENDING:\n`;
    output += `- Visual: ${scene.previousSceneEnding.visualState}\n`;
    output += `- Audio: ${scene.previousSceneEnding.audioState}\n`;
    output += `- Emotional: ${scene.previousSceneEnding.emotionalState}\n\n`;
  }
  
  return output;
};

/**
 * Export all scenes in an episode
 */
export const exportEpisodeForVEO3 = (episode: Episode): string => {
  let output = `================================================\n`;
  output += `EPISODE: ${episode.title}\n`;
  output += `VEO3 SCENE SCRIPTS EXPORT\n`;
  output += `================================================\n\n`;
  
  let sceneNumber = 0;
  
  for (const act of episode.acts) {
    output += `\n${'='.repeat(50)}\n`;
    output += `ACT: ${act.title}\n`;
    output += `${'='.repeat(50)}\n\n`;
    
    for (const scene of act.scenes) {
      sceneNumber++;
      output += exportSceneForVEO3(scene, sceneNumber);
      output += `\n\n`;
    }
  }
  
  return output;
};

/**
 * Download text file helper
 */
export const downloadTextFile = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Download JSON file helper
 */
export const downloadJSONFile = (content: any, filename: string): void => {
  const jsonString = JSON.stringify(content, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Estimate scene duration from action count and dialogue
 */
export const estimateSceneDuration = (sceneDescription: string): number => {
  // Count action markers (periods, semicolons)
  const actionCount = (sceneDescription.match(/[.;]/g) || []).length;
  
  // Rough estimate: 2-3 seconds per action beat, minimum 5s, maximum 15s
  const estimate = Math.max(5, Math.min(15, actionCount * 2.5));
  
  return Math.round(estimate);
};

/**
 * Parse scene script to extract structured data
 */
const parseSceneScript = (script: string): any => {
  const sections: any = {};
  
  // Extract ratio
  const ratioMatch = script.match(/RATIO:\s*([^\n]+)/i);
  sections.ratio = ratioMatch ? ratioMatch[1].trim() : "16:9";
  
  // Extract duration
  const durationMatch = script.match(/DURATION:\s*(\d+)\s*seconds?/i);
  sections.duration_seconds = durationMatch ? parseInt(durationMatch[1]) : null;
  
  // Extract style
  const styleMatch = script.match(/STYLE:\s*([^\n]+)/i);
  sections.style = styleMatch ? styleMatch[1].trim() : null;
  
  // Extract color palette
  const colorPaletteMatch = script.match(/COLOR PALETTE:\s*([^\n]+)/i);
  if (colorPaletteMatch) {
    const colors = colorPaletteMatch[1].match(/#[0-9A-F]{6}/gi) || [];
    sections.color_palette_hex = colors;
  }
  
  // Extract lighting Kelvin
  const kelvinMatches = script.match(/(\d{4,5})K/g);
  if (kelvinMatches) {
    sections.lighting_kelvin = kelvinMatches.map(k => parseInt(k.replace('K', '')));
  }
  
  // Extract negative prompt
  const negativeMatch = script.match(/NEGATIVE PROMPT:\s*([^\n]+)/i);
  sections.negative_prompt = negativeMatch ? negativeMatch[1].trim() : null;
  
  return sections;
};

/**
 * Export episode as structured JSON for VEO3
 */
export const exportEpisodeAsJSON = (episode: Episode, characters: Character[]): any => {
  let sceneNumber = 0;
  
  const enrichedCharacters = characters.map(enrichCharacterWithHexCodes);
  
  const scenes = episode.acts.flatMap((act, actIndex) => 
    act.scenes.map((scene, sceneIndex) => {
      sceneNumber++;
      
      const parsedData = parseSceneScript(scene.script);
      
      return {
        scene_number: sceneNumber,
        act_number: actIndex + 1,
        act_title: act.title,
        scene_title: scene.title,
        duration: scene.duration || parsedData.duration_seconds || estimateSceneDuration(scene.script),
        
        // VEO3 technical specs
        video_specs: {
          ratio: parsedData.ratio,
          duration_seconds: scene.duration || parsedData.duration_seconds,
          style: parsedData.style,
          color_palette_hex: parsedData.color_palette_hex || [],
          lighting_kelvin: parsedData.lighting_kelvin || [],
          negative_prompt: parsedData.negative_prompt,
        },
        
        // VEO3 prompt (full script)
        prompt: scene.script,
        
        // Continuity
        continuity_note: scene.continuityNote || null,
        
        // Previous scene context (for VEO3 extend)
        previous_scene_ending: scene.previousSceneEnding ? {
          visual_state: scene.previousSceneEnding.visualState,
          audio_state: scene.previousSceneEnding.audioState,
          emotional_state: scene.previousSceneEnding.emotionalState,
          timestamp: scene.previousSceneEnding.timestamp
        } : null,
        
        // Current scene ending (for next scene)
        ending_state: scene.endingState ? {
          visual_state: scene.endingState.visualState,
          audio_state: scene.endingState.audioState,
          emotional_state: scene.endingState.emotionalState,
          timestamp: scene.endingState.timestamp
        } : null,
        
        // VEO3 extend ready flag
        veo3_extend_ready: !!(scene.endingState && scene.endingState.visualState),
        
        // Storyboard
        storyboard_image: scene.storyboardImageB64 ? `data:image/png;base64,${scene.storyboardImageB64}` : null,
        
        // Video
        video_uri: scene.videoUri || null,
        video_generated: !!scene.videoUri,
      };
    })
  );
  
  // Calculate statistics
  const totalDuration = scenes.reduce((sum, s) => sum + (s.duration || 0), 0);
  const scenesWithContinuity = scenes.filter(s => s.previous_scene_ending).length;
  const scenesWithEnding = scenes.filter(s => s.ending_state).length;
  const scenesExtendReady = scenes.filter(s => s.veo3_extend_ready).length;
  const scenesWithVideo = scenes.filter(s => s.video_generated).length;
  const scenesWithStoryboard = scenes.filter(s => s.storyboard_image).length;
  
  return {
    episode: {
      title: episode.title,
      total_scenes: sceneNumber,
      acts: episode.acts.length,
      total_duration_seconds: totalDuration,
      total_duration_formatted: `${Math.floor(totalDuration / 60)}m ${totalDuration % 60}s`,
    },
    
    production_status: {
      scenes_with_continuity: scenesWithContinuity,
      scenes_with_ending_state: scenesWithEnding,
      veo3_extend_ready_count: scenesExtendReady,
      videos_generated: scenesWithVideo,
      storyboards_generated: scenesWithStoryboard,
      completion_percentage: Math.round((scenesWithVideo / sceneNumber) * 100),
    },
    
    characters: enrichedCharacters.map(char => ({
      character_id: char.characterId,
      name: char.name,
      species: char.species,
      age: char.age,
      
      appearance: {
        height: char.physicality?.height,
        height_cm: char.physicality?.heightCm,
        skin_tone: char.physicality?.skinToneAndTexture,
        skin_tone_hex: char.physicality?.skinToneHex,
        eyes: char.headAndFace?.eyes,
        eye_color_hex: char.headAndFace?.eyeColorHex,
        hair: char.headAndFace?.hairStyleAndColor,
        hair_color_hex: char.headAndFace?.hairColorHex,
        build: char.physicality?.build,
        distinguishing_marks: char.physicality?.distinguishingMarks,
      },
      
      attire: {
        primary_outfit: char.attire?.primaryOutfit,
        accessories: char.attire?.accessories,
        color_palette: char.attire?.colorPalette,
        color_hex_codes: char.attire?.outfitColorHexCodes,
      },
      
      voice_profile: char.voiceProfile ? {
        voice_id: char.voiceProfile.voiceId,
        pitch: char.voiceProfile.pitch,
        fundamental_frequency: char.voiceProfile.fundamentalFrequency,
        timbre: char.voiceProfile.timbre,
        texture: char.voiceProfile.texture,
        pace: char.voiceProfile.pace,
      } : null,
      
      movement: {
        gait: char.personalityAndMovement?.gait,
        signature_gesture: char.personalityAndMovement?.signatureGesture,
      },
      
      character_sheet_image: char.characterSheetB64 || null,
    })),
    
    scenes: scenes,
    
    export_metadata: {
      format_version: "1.0",
      export_date: new Date().toISOString(),
      optimized_for: "VEO3 Flow",
      features: [
        "hex_color_precision",
        "scene_continuity",
        "character_consistency",
        "technical_specifications",
        "frame_accurate_timing",
        "veo3_extend_support",
        "parsed_video_specs"
      ],
      usage_instructions: {
        individual_scenes: "Each scene in 'scenes' array can be used independently in VEO3",
        extend_scene: "Use 'ending_state' from previous scene as context for next scene",
        character_consistency: "Use 'character_id' and hex codes to maintain appearance",
        video_generation: "Use 'prompt' field for VEO3 generation, 'video_specs' for configuration"
      }
    }
  };
};

/**
 * Export single scene as JSON for VEO3
 */
export const exportSingleSceneAsJSON = (
  scene: Scene,
  sceneNumber: number,
  actNumber: number,
  actTitle: string,
  characters: Character[]
): any => {
  const enrichedCharacters = characters.map(enrichCharacterWithHexCodes);
  const parsedData = parseSceneScript(scene.script);
  
  // Find characters mentioned in this scene
  const sceneCharacterIds = enrichedCharacters
    .filter(char => scene.script.includes(char.name))
    .map(char => char.characterId);
  
  return {
    scene_info: {
      scene_number: sceneNumber,
      act_number: actNumber,
      act_title: actTitle,
      scene_title: scene.title,
      duration: scene.duration || parsedData.duration_seconds || estimateSceneDuration(scene.script),
    },
    
    video_specs: {
      ratio: parsedData.ratio,
      duration_seconds: scene.duration || parsedData.duration_seconds,
      style: parsedData.style,
      color_palette_hex: parsedData.color_palette_hex || [],
      lighting_kelvin: parsedData.lighting_kelvin || [],
      negative_prompt: parsedData.negative_prompt,
    },
    
    veo3_prompt: scene.script,
    
    continuity: {
      note: scene.continuityNote || null,
      previous_scene_ending: scene.previousSceneEnding || null,
      current_scene_ending: scene.endingState || null,
      extend_ready: !!(scene.endingState && scene.endingState.visualState),
    },
    
    characters_in_scene: enrichedCharacters
      .filter(char => sceneCharacterIds.includes(char.characterId))
      .map(char => ({
        character_id: char.characterId,
        name: char.name,
        appearance: {
          skin_tone_hex: char.physicality?.skinToneHex,
          eye_color_hex: char.headAndFace?.eyeColorHex,
          hair_color_hex: char.headAndFace?.hairColorHex,
          outfit_color_hex_codes: char.attire?.outfitColorHexCodes,
        },
        voice_profile: char.voiceProfile,
      })),
    
    assets: {
      storyboard_image: scene.storyboardImageB64 ? `data:image/png;base64,${scene.storyboardImageB64}` : null,
      video_uri: scene.videoUri || null,
      video_generated: !!scene.videoUri,
    },
    
    export_metadata: {
      format_version: "1.0",
      export_date: new Date().toISOString(),
      optimized_for: "VEO3 Flow - Single Scene",
    }
  };
};
