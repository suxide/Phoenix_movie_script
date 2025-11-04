// types.ts

export enum WorkflowStep {
  GALLERY,
  PROJECT_CREATION,
  PROMPT_INPUT,
  REFINEMENT_LOOP,
  STORY_OUTPUT
}

export interface ProjectConfig {
  title: string;
  theme: string;
  // FIX: Remove 'series' and 'commercial' from the videoType union to simplify the UI as requested.
  videoType: 'animated_short' | 'movie';
  genre: string; // Allow for custom user input
  length: string;
  style: string; // Allow for custom user input
  seriesTitle?: string;
  product?: string; // For 'commercial' video type
  productImageB64?: string; // For 'commercial' with an image
  productImageMimeType?: string; // MIME type for the product image
}

export interface CharacterPhysicality {
    height: string;
    posture: string;
    build: string;
    skinToneAndTexture: string;
    distinguishingMarks: string;
    // Technical specs for VEO3 consistency
    heightCm?: number; // Height in cm for precise specs
    skinToneHex?: string; // Hex code for exact skin color
}

export interface CharacterHeadAndFace {
    faceShape: string;
    eyes: string;
    hairStyleAndColor: string;
    facialExpressionRange: string;
    // Technical specs for VEO3 consistency
    eyeColorHex?: string; // Hex code for exact eye color
    hairColorHex?: string; // Hex code for exact hair color
}

export interface CharacterAttire {
    primaryOutfit: string;
    accessories: string;
    colorPalette: string;
    // Technical specs for VEO3 consistency
    outfitColorHexCodes?: string[]; // Array of hex codes for outfit colors
}

export interface CharacterPersonalityAndMovement {
    corePersonality: string;
    signatureGesture: string;
    gait: string;
    voiceToneAndPace: string;
}

// Voice profile for dialogue consistency
export interface VoiceProfile {
    voiceId: string; // Unique ID like "PROTAGONIST_ALTO_001"
    pitch: string; // e.g., "Medium (Alto range)"
    fundamentalFrequency: string; // e.g., "200Hz (190-215Hz range)"
    timbre: string; // e.g., "Warm, clear, authentic"
    texture: string; // e.g., "Spoken dialogue, not melodic"
    pace: string; // e.g., "Natural conversational pace"
}

export interface CharacterPsychology {
    primaryMotivation: string;
    greatestFear: string;
    internalConflict: string;
    emotionalRange: string;
}

export interface CharacterNarrative {
    roleInStory: string;
    characterArc: string;
    definingMoment: string;
}

export interface CharacterImages {
    fullBodyFront?: string;
    // --- SIMPLIFICATION ---
    // The following 17 assets have been commented out to simplify the character
    // sheet generation to a single full-body image. The original workflow
    // generated a complete set of production-ready assets for animators.
    /*
    fullBodyBack?: string;
    fullBodySideLeft?: string; // Renamed from fullBodySide
    fullBodyFrontThreeQuarterLeft?: string; // Renamed from fullBodyThreeQuarter
    fullBodySideRight?: string; // New
    fullBodyFrontThreeQuarterRight?: string; // New
    fullBodyBackThreeQuarterLeft?: string; // New
    fullBodyBackThreeQuarterRight?: string; // New
    portraitNeutral?: string;
    portraitHappy?: string;
    portraitAngry?: string;
    portraitSurprised?: string;
    actionPose1?: string;
    casualPose1?: string;
    walkCycle1?: string;
    walkCycle2?: string;

    walkCycle3?: string;
    walkCycle4?: string;
    */
}

export interface Character {
  name: string;
  species: string;
  age: string;
  coreConcept: string; // High-level summary
  
  physicality: CharacterPhysicality;
  headAndFace: CharacterHeadAndFace;
  attire: CharacterAttire;
  personalityAndMovement: CharacterPersonalityAndMovement;
  psychology: CharacterPsychology;
  narrative: CharacterNarrative;

  characterSheetB64?: string; // The final, composited character sheet image
  
  // VEO3 Technical Specs
  characterId?: string; // Unique ID like "PROTAGONIST_001"
  voiceProfile?: VoiceProfile; // For dialogue scenes
  
  isGeneratingSheet?: boolean;
  isReplacingFace?: boolean; // New state for face replacement functionality
  isRegeneratingDetails?: boolean; // For detail regeneration loading state
  isSyncingDetails?: boolean; // For syncing text details to the image
}


export interface IterationLog {
  id: number;
  title: string;
  content: string;
}

export interface VisualAsset {
  description: string;
  imageB64?: string;
  isRegenerating?: boolean;
  // Technical specs extracted from description/generation
  colorPaletteHex?: string[]; // Array of hex codes
  lightingKelvin?: number; // Color temperature
  technicalNotes?: string; // ISO, grain, style notes
}

export interface KeyObject extends VisualAsset {
  name: string;
}


// --- New Hierarchical Story Structure ---

// Previous scene ending state for seamless continuity
export interface SceneEndingState {
  visualState: string; // Character positions, camera position, frame composition
  audioState: string; // Sound levels, active sounds
  emotionalState: string; // Character emotional states
  timestamp: number; // Scene duration for reference
}

export interface Scene {
  title: string;
  script: string; // The full, detailed script for the scene
  continuityNote?: string; // Connects this scene to the next
  storyboardImageB64?: string;
  isVisualizing?: boolean;
  isRegeneratingScript?: boolean;
  isGeneratingVideo?: boolean;
  videoGenerationProgress?: string;
  videoUri?: string;
  videoGenerationError?: string;
  // VEO3 continuity
  endingState?: SceneEndingState; // How this scene ends (for next scene)
  previousSceneEnding?: SceneEndingState; // How previous scene ended (for this scene)
  duration?: number; // Estimated duration in seconds
}

export interface Act {
  title: string;
  scenes: Scene[];
}

export interface Episode {
  title: string;
  acts: Act[];
}

// For the planning phase before final script generation
export interface ScenePlan {
  title: string;
  description: string;
}
export interface ActPlan {
  title: string;
  scenes: ScenePlan[];
}
export interface EpisodePlan {
  title: string;
  acts: ActPlan[];
}

// New type for persisted stories
export interface SavedStory {
  id: string;
  projectConfig: ProjectConfig;
  storyModel: Episode;
  characters: Character[];
  establishingShot: VisualAsset | null;
  stylePalette: VisualAsset | null;
  keyObject: KeyObject | null;
  createdAt: string;
}