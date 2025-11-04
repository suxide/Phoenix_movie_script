// services/geminiService.ts

import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ProjectConfig, Character, EpisodePlan, Episode, VisualAsset, KeyObject, ScenePlan, Scene, CharacterImages } from '../types';

const getAiClient = () => {
  if (!process.env.API_KEY) {
    // This will be handled by the UI key selection flow, but as a safeguard:
    throw new Error("API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
}

// --- Schemas for Structured JSON output ---

// FIX: Add schema for project idea generation.
const projectIdeaSchema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING },
        theme: { type: Type.STRING },
        genre: { type: Type.STRING },
        style: { type: Type.STRING },
        seriesTitle: { type: Type.STRING, description: "A creative title for the whole series, if applicable." },
    },
    required: ["title", "theme", "genre", "style"],
};

const characterPhysicalitySchema = {
    type: Type.OBJECT,
    properties: {
        height: { type: Type.STRING },
        posture: { type: Type.STRING },
        build: { type: Type.STRING },
        skinToneAndTexture: { type: Type.STRING },
        distinguishingMarks: { type: Type.STRING },
    },
    required: ["height", "posture", "build", "skinToneAndTexture", "distinguishingMarks"]
};

const characterHeadAndFaceSchema = {
    type: Type.OBJECT,
    properties: {
        faceShape: { type: Type.STRING },
        eyes: { type: Type.STRING },
        hairStyleAndColor: { type: Type.STRING },
        facialExpressionRange: { type: Type.STRING },
    },
    required: ["faceShape", "eyes", "hairStyleAndColor", "facialExpressionRange"]
};

const characterAttireSchema = {
    type: Type.OBJECT,
    properties: {
        primaryOutfit: { type: Type.STRING },
        accessories: { type: Type.STRING },
        colorPalette: { type: Type.STRING },
    },
    required: ["primaryOutfit", "accessories", "colorPalette"]
};

const characterPersonalityAndMovementSchema = {
    type: Type.OBJECT,
    properties: {
        corePersonality: { type: Type.STRING },
        signatureGesture: { type: Type.STRING },
        gait: { type: Type.STRING },
        voiceToneAndPace: { type: Type.STRING },
    },
    required: ["corePersonality", "signatureGesture", "gait", "voiceToneAndPace"]
};

const characterPsychologySchema = {
    type: Type.OBJECT,
    properties: {
        primaryMotivation: { type: Type.STRING },
        greatestFear: { type: Type.STRING },
        internalConflict: { type: Type.STRING },
        emotionalRange: { type: Type.STRING },
    },
    required: ["primaryMotivation", "greatestFear", "internalConflict", "emotionalRange"]
};

const characterNarrativeSchema = {
    type: Type.OBJECT,
    properties: {
        roleInStory: { type: Type.STRING },
        characterArc: { type: Type.STRING },
        definingMoment: { type: Type.STRING },
    },
    required: ["roleInStory", "characterArc", "definingMoment"]
};

const characterSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    species: { type: Type.STRING },
    age: { type: Type.STRING },
    coreConcept: { type: Type.STRING, description: "A high-level, one-sentence summary of the character's role and essence." },
    physicality: characterPhysicalitySchema,
    headAndFace: characterHeadAndFaceSchema,
    attire: characterAttireSchema,
    personalityAndMovement: characterPersonalityAndMovementSchema,
    psychology: characterPsychologySchema,
    narrative: characterNarrativeSchema,
  },
  required: ["name", "species", "age", "coreConcept", "physicality", "headAndFace", "attire", "personalityAndMovement", "psychology", "narrative"]
};

const charactersSchema = {
  type: Type.ARRAY,
  items: characterSchema,
};

const scenePlanSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING, description: "A detailed paragraph describing the events, character actions, and setting of this scene." },
  },
  required: ["title", "description"],
};

const actPlanSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    scenes: { type: Type.ARRAY, items: scenePlanSchema },
  },
  required: ["title", "scenes"],
};

const episodePlanSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    acts: { type: Type.ARRAY, items: actPlanSchema },
  },
  required: ["title", "acts"],
};

const sceneSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    script: { type: Type.STRING, description: "The full, detailed script prompt for this scene, following the 'Super Mega Detail' format." },
    continuityNote: { type: Type.STRING, description: "A brief note explaining how this scene connects to the next one." },
    duration: { type: Type.NUMBER, description: "Estimated scene duration in seconds" },
    endingVisualState: { type: Type.STRING, description: "Precise description of final frame: character positions, angles, poses, camera position" },
    endingAudioState: { type: Type.STRING, description: "Final audio state: sound levels in dB, active sounds, what cuts/fades" },
    endingEmotionalState: { type: Type.STRING, description: "Character emotional states at scene end" },
  },
  required: ["title", "script"],
};

const actSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    scenes: { type: Type.ARRAY, items: sceneSchema },
  },
  required: ["title", "scenes"],
};

const episodeSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    acts: { type: Type.ARRAY, items: actSchema },
  },
  required: ["title", "acts"],
};


// --- Service Functions ---

export const generateProjectConfigFromSpark = async (
  sparkText: string,
  sparkImage: { data: string; mimeType: string } | null,
  config: { videoType: ProjectConfig['videoType'] },
  seed: number
): Promise<Partial<ProjectConfig>> => {
  const ai = getAiClient();
  
  const sparkInstruction = sparkText 
    ? `The user's text spark is: "${sparkText}"` 
    : "The user has provided only an image as a spark.";

  const promptText = `You are a world-class creative director. A client has provided a 'creative spark'—it could be a simple phrase, a detailed concept, or an evocative image. Your task is to expand this spark into a full project concept.

Project Context:
- Video Type: ${config.videoType}

${sparkInstruction}

Analyze the provided text and/or image. Generate a creative and fitting Title, Theme, Genre, and Style.
If the video type is 'series', also generate a 'seriesTitle'.

The output MUST be a single, valid JSON object.`;

  const textPart = { text: promptText };
  const parts: ({ text: string } | { inlineData: { data: string; mimeType: string; } })[] = [textPart];

  if (sparkImage) {
    const imagePart = {
      inlineData: {
        data: sparkImage.data,
        mimeType: sparkImage.mimeType,
      },
    };
    parts.unshift(imagePart);
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts },
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: projectIdeaSchema,
    },
  });

  return JSON.parse(response.text);
};


// FIX: Implement missing function to generate a project idea from an image.
export const generateProjectIdeaFromImage = async (
  mediaData: { data: string; mimeType: string },
  config: { videoType: ProjectConfig['videoType']; product?: string },
  seed: number
): Promise<Partial<ProjectConfig>> => {
  const ai = getAiClient();
  const promptText = `You are a world-class creative director. Based on the provided image and project context, brainstorm a compelling project idea.

Project Context:
- Video Type: ${config.videoType}
${config.product ? `- Product: ${config.product}` : ''}

Analyze the image and generate a creative and fitting Title, Theme, Genre, and Style.
If the video type is 'series', also generate a 'seriesTitle'.

Return the result as a single JSON object.`;

  const imagePart = {
    inlineData: {
      data: mediaData.data,
      mimeType: mediaData.mimeType,
    },
  };
  const textPart = { text: promptText };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [imagePart, textPart] },
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: projectIdeaSchema,
    },
  });

  return JSON.parse(response.text);
};

// FIX: Implement missing function to generate a project idea without an image.
export const generateProjectIdea = async (
  config: { videoType: ProjectConfig['videoType']; product?: string },
  seed: number
): Promise<Partial<ProjectConfig>> => {
  const ai = getAiClient();
  const prompt = `You are an award-winning, avant-garde creative director known for wildly imaginative and unexpected ideas. Your task is to brainstorm a project idea that is profoundly creative, genre-bending, and guaranteed to surprise. Avoid clichés and predictable concepts at all costs. Think about combining two completely unrelated concepts to create something new.

For example, instead of a simple 'fantasy' story, you might suggest 'a noir detective story set in a city where emotions are traded as physical currency'. Instead of a standard 'sci-fi', you might propose 'a Ghibli-style animated short about a lonely janitor on a space station who befriends a sentient nebula'.

Project Context:
- Video Type: ${config.videoType}
${config.product ? `- Product: ${config.product}` : ''}

Your goal is MAXIMUM creativity. Generate a fitting Title, Theme, Genre, and Style that reflect this unique vision.
If the video type is 'series', also generate a compelling 'seriesTitle'.

Return the result as a single JSON object.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: projectIdeaSchema,
    },
  });

  return JSON.parse(response.text);
};

// FIX: Implement missing function to generate an idea for a single field.
export const generateFieldIdea = async (
  fieldName: 'title' | 'theme' | 'genre' | 'style',
  config: ProjectConfig,
  seed: number
): Promise<string> => {
  const ai = getAiClient();
  
  const projectDetails = `
Project Details:
- Title: ${config.title || '(Not yet defined)'}
- Theme: ${config.theme || '(Not yet defined)'}
- Genre: ${config.genre || '(Not yet defined)'}
- Style: ${config.style || '(Not yet defined)'}
- Video Type: ${config.videoType}`;

  let instruction = '';
  switch (fieldName) {
    case 'title':
      instruction = `You are a world-class title writer. Based on the project details below, brainstorm a single, compelling, and memorable title. It should be evocative and hint at the story's core. Return ONLY the title text, without quotes.`;
      break;
    case 'theme':
      instruction = `You are a literary analyst. Based on the project details below, suggest a single, profound and specific theme. Avoid generic themes like "love" or "good vs. evil". Instead, suggest something nuanced like "the struggle for identity in a conformist society" or "the corrosive effect of secrets on a family". Return ONLY the theme text, without quotes.`;
      break;
    case 'genre':
      instruction = `You are a film genre expert. Based on the project details below, suggest a single, interesting genre. You can suggest a classic genre or a creative hybrid (e.g., "Gothic Sci-Fi" or "Mythological Noir"). Return ONLY the genre text, without quotes.`;
      break;
    case 'style':
      instruction = `You are a visual artist and art director. Based on the project details below, describe a single, specific and evocative visual style. Go beyond single-word answers. For example, instead of just "Anime", suggest "A blend of 90s mecha anime with vaporwave color palettes and cel-shaded characters". Return ONLY the style description, without quotes.`;
      break;
  }

  const prompt = `${instruction}\n\n${projectDetails}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: { seed },
  });

  // Clean up the response to remove potential quotes or markdown
  return response.text.trim().replace(/^"|"$/g, '');
};

export const enhancePrompt = async (
  config: ProjectConfig,
  userPrompt: string,
  seed: number
): Promise<string> => {
    const ai = getAiClient();
    // FIX: The 'series' videoType has been removed, simplifying this logic.
    const context = `This is for a standalone ${config.videoType} titled "${config.title}".`;
  
    const promptText = `Based on this project config:
- ${context}
- Style: ${config.style}
- Genre: ${config.genre}
- Theme: ${config.theme}
- Target Length: ${config.length} minutes

And this user idea: "${userPrompt}"

Enhance the user's idea into a single, vivid paragraph. This paragraph will serve as the master prompt for the story. Infuse it with visual details, emotional depth, and structural hints suitable for the specified style and genre. Make it compelling and ready for a creative agent to build a full story from it.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: promptText,
    config: { seed }
  });
  return response.text;
};

export const brainstormStoryIdea = async (
  config: ProjectConfig,
  seed: number
): Promise<string> => {
  const ai = getAiClient();
  const prompt = `You are a world-class creative writer. Brainstorm a simple, one-sentence story idea that fits the following project configuration:
- Title: ${config.title}
- Style: ${config.style}
- Genre: ${config.genre}
- Theme: ${config.theme}
Your idea should be a complete sentence and serve as a great starting point for a story.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: { seed }
  });
  return response.text;
};

export const generateCharacters = async (
  config: ProjectConfig,
  enhancedPrompt: string,
  seed: number
): Promise<Character[]> => {
  const ai = getAiClient();
  
  // Helper function for style-specific guidance
  const getStyleGuidance = (style: string): string => {
    const lowerStyle = style.toLowerCase();
    if (lowerStyle.includes('cyberpunk')) {
      return '• Neon-lit tech integration, worn synthetic materials, holographic elements\n• Street-level grit mixed with high-tech augmentation\n• Brands, corporate logos, data displays as visual elements';
    } else if (lowerStyle.includes('ghibli') || lowerStyle.includes('anime')) {
      return '• Hand-crafted natural materials, flowing garments, organic shapes\n• Soft, warm color palettes with nature-inspired tones\n• Whimsical details, artisanal accessories, weathered comfort';
    } else if (lowerStyle.includes('noir') || lowerStyle.includes('detective')) {
      return '• Shadow-heavy aesthetics, vintage 1940s-50s fashion\n• Fedoras, trench coats, cigarette smoke atmosphere\n• Monochrome or desaturated palettes with strategic color pops';
    } else if (lowerStyle.includes('fantasy') || lowerStyle.includes('medieval')) {
      return '• Hand-forged metals, leather, natural fabrics\n• Heraldic symbols, cultural emblems, worn battle gear\n• Earth tones with jewel accents for royalty/magic';
    } else if (lowerStyle.includes('sci-fi') || lowerStyle.includes('space')) {
      return '• Sleek materials, functional design, advanced textiles\n• Minimalist tech integration, holographic displays\n• Clean lines with purposeful asymmetry';
    } else {
      return '• Materials and design language authentic to the specified style\n• Cultural/historical accuracy if applicable\n• Visual cohesion across all character elements';
    }
  };
  
  const prompt = `You are an ELITE character designer with decades of experience creating unforgettable, multi-dimensional characters for award-winning films and series. Your expertise spans visual design, psychology, narrative structure, and world-building.

🎯 PROJECT CONTEXT:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Visual Style: ${config.style}
• Genre: ${config.genre}
• Theme: ${config.theme}
• Story Premise: "${enhancedPrompt}"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎭 CHARACTER CREATION MANDATE:

Generate 1-3 EXCEPTIONAL characters that are:
✓ Visually ICONIC and instantly recognizable
✓ Psychologically COMPLEX with clear internal conflicts
✓ Narratively ESSENTIAL to the story's emotional core
✓ Stylistically PERFECT for the "${config.style}" aesthetic

═══════════════════════════════════════════════════════════════

📋 DETAILED REQUIREMENTS BY CATEGORY:

1. CORE IDENTITY (Foundation)
   • Name: Memorable, culturally appropriate, hints at character essence
   • Species: Specific biological/fantastical type
   • Age: Exact or apparent age with implications for their life stage
   • Core Concept: One powerful sentence capturing their essence and contradiction

2. PHYSICALITY (Body Language & Presence)
   • Height: Exact with narrative purpose (imposing, unassuming, etc.)
   • Posture: How they carry themselves - reveals confidence, trauma, status
   • Build: Body type with SPECIFIC details (wiry-muscular, soft but strong, etc.)
   • Skin Tone & Texture: Rich, specific descriptions (sun-weathered copper, porcelain with freckles, midnight blue with bioluminescent patterns)
   • Distinguishing Marks: Scars, tattoos, birthmarks with STORIES behind them

3. HEAD & FACE (Window to the Soul)
   • Face Shape: Specific geometry (angular with sharp cheekbones, round with soft curves)
   • Eyes: Color, shape, emotional depth (haunted jade eyes, mischievous amber with crow's feet)
   • Hair: Style, color, texture, maintenance (wild silver locks, meticulously braided obsidian)
   • Expression Range: Default expression + range (resting skepticism to explosive joy)

4. ATTIRE & ACCESSORIES (Visual Storytelling)
   CRITICAL: Must be 100% AUTHENTIC to "${config.style}" aesthetic!
   
   • Primary Outfit: 2-3 sentences with SPECIFIC materials, cuts, wear patterns
     ✗ BAD: "Blue jacket and pants"
     ✓ GOOD: "Battle-worn leather duster with reinforced shoulders, covered in hand-stitched repairs; underneath, a faded band t-shirt from a concert 10 years ago"
   
   • Accessories: Functional AND symbolic items (heirloom pocket watch, cybernetic arm with custom engravings)
   • Color Palette: 3-5 specific colors with emotional/symbolic meaning

5. PERSONALITY & MOVEMENT (How They Exist in Space)
   • Core Personality: Primary traits with contradictions (stoic warrior with hidden warmth)
   • Signature Gesture: ONE specific, repeatable physical tell (adjusts glasses when lying, cracks knuckles before conflict)
   • Gait: How they move through the world (confident stride vs. nervous shuffle)
   • Voice & Speech: Tone, pace, verbal tics, accent notes

6. PSYCHOLOGY (Inner Landscape) 🆕
   • Primary Motivation: What drives every decision? (redemption, protection, discovery, revenge)
   • Greatest Fear: Deep, primal fear that shapes their choices
   • Internal Conflict: The war within themselves (duty vs. desire, truth vs. loyalty)
   • Emotional Range: Spectrum from baseline to extremes with triggers

7. NARRATIVE FUNCTION (Story Architecture) 🆕
   • Role in Story: Protagonist/Antagonist/Catalyst with specific function
   • Character Arc: Clear transformation from state A → state B
   • Defining Moment: ONE pivotal backstory event that made them who they are

═══════════════════════════════════════════════════════════════

🎨 STYLE ALIGNMENT REQUIREMENTS:

For "${config.style}", your descriptions MUST include:
${getStyleGuidance(config.style)}

═══════════════════════════════════════════════════════════════

⚠️ CRITICAL QUALITY STANDARDS:

✓ VISUAL SPECIFICITY: Every physical description must paint a clear mental image
✓ EMOTIONAL DEPTH: Characters should feel like real people with complex inner lives
✓ NARRATIVE INTEGRATION: Each detail should serve the story and theme
✓ STYLE AUTHENTICITY: 100% alignment with "${config.style}" visual language
✓ MEMORABILITY: Each character should be instantly distinguishable
✓ BACKSTORY HINTS: Details suggest rich history without exposition dumps
✓ CONFLICT POTENTIAL: Internal/external conflicts clearly defined for drama

═══════════════════════════════════════════════════════════════

Return a JSON array of 1-3 extraordinary characters that would elevate any production.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: charactersSchema,
    }
  });

  return JSON.parse(response.text);
};


export const generateCharacterSheetAssets = async (
    character: Character,
    projectStyle: string
): Promise<CharacterImages> => {
    const ai = getAiClient();

    // This function now generates a single, comprehensive character sheet image
    // based on a detailed prompt structure provided by the user.

    const fullCharacterDescription = `
**CHARACTER ESSENCE**
*   Species/Race: ${character.species}
*   Age Appearance: ${character.age}
*   Core Concept: ${character.coreConcept}

**PHYSICAL ATTRIBUTES**
*   Build & Stature: ${character.physicality.build}
*   Posture & Bearing: ${character.physicality.posture}
*   Height: ${character.physicality.height}
*   Skin: ${character.physicality.skinToneAndTexture}
*   Distinguishing Features: ${character.physicality.distinguishingMarks}

**FACE & HEAD DETAILS**
*   Face Structure: ${character.headAndFace.faceShape}
*   Eyes: ${character.headAndFace.eyes}
*   Hair: ${character.headAndFace.hairStyleAndColor}
*   Expression Range: ${character.headAndFace.facialExpressionRange}

**ATTIRE & ACCESSORIES**
*   Primary Outfit: ${character.attire.primaryOutfit}
*   Accessories: ${character.attire.accessories}
*   Color Scheme: ${character.attire.colorPalette}

**PERSONALITY & MOVEMENT**
*   Core Personality: ${character.personalityAndMovement.corePersonality}
*   Signature Gestures: ${character.personalityAndMovement.signatureGesture}
*   Movement Style: ${character.personalityAndMovement.gait}
*   Voice & Speech: ${character.personalityAndMovement.voiceToneAndPace}

**PSYCHOLOGICAL TRAITS (Inform Expression/Posture)**
*   Primary Motivation: ${character.psychology?.primaryMotivation || 'To be determined'}
*   Emotional Range: ${character.psychology?.emotionalRange || 'Standard human range'}
*   Role in Story: ${character.narrative?.roleInStory || 'Supporting character'}
`;

    const prompt = `🎨 PROFESSIONAL CHARACTER TURNAROUND SHEET GENERATION 🎨
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CHARACTER: [${character.name.toUpperCase()}]
FORMAT: 16:9 Widescreen Professional Character Design Sheet

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 PRIMARY DIRECTIVE:
Create a PRODUCTION-READY character turnaround sheet that meets AAA game/film industry standards. This sheet will be used by animators, riggers, and VFX artists to bring this character to life.

═══════════════════════════════════════════════════════════════

📐 EXACT LAYOUT SPECIFICATION (CRITICAL - NO DEVIATION):

Horizontal arrangement from LEFT to RIGHT with equal spacing:

┌─────────────────────────────────────────────────────────────┐
│  [FRONT]    [LEFT SIDE]    [RIGHT SIDE]    [BACK]           │
│     ↑            ↑              ↑             ↑              │
│  View 1      View 2         View 3        View 4            │
└─────────────────────────────────────────────────────────────┘

MANDATORY REQUIREMENTS:
✓ EXACTLY 4 distinct views - NO MORE, NO LESS
✓ Each view MUST be completely UNIQUE (no duplicates or mirroring)
✓ All 4 figures PERFECTLY aligned on the same baseline/ground plane
✓ Identical scale and proportions across all views
✓ Clear, readable text labels beneath each view
✓ Neutral T-pose or relaxed standing pose (arms slightly away from body)

═══════════════════════════════════════════════════════════════

🎨 VISUAL QUALITY STANDARDS (PRODUCTION-GRADE):

**1. RENDERING EXCELLENCE:**
• Crisp, clean linework with professional line weights
• Subtle cel-shading or form-defining shadows
• NO blurriness, smudging, or artifacting
• Sharp focus on all anatomical and costume details
• Professional digital painting finish

**2. CONSISTENCY ENFORCEMENT:**
• Every clothing seam, zipper, button must appear identically across all applicable views
• Hair flow and volume must remain consistent from all angles
• Accessories positioned exactly where they would naturally sit
• Color values identical across all views (no lighting variation between poses)
• Proportions locked: if arm is X% of body height in front, it's X% in ALL views

**3. ANATOMICAL PRECISION:**
• Correct human/creature anatomy for the species
• Believable joint placement (shoulders, elbows, hips, knees)
• Accurate skeletal structure underlying the form
• Realistic weight distribution in standing pose
• Proper perspective for each viewing angle

**4. DETAIL RENDERING:**
• Fabric textures clearly visible (leather grain, cloth weave, metal shine)
• Individual accessory details rendered with care
• Hair strands/style clearly defined
• Facial features sharp and expressive even in full-body view
• Distinguishing marks (scars, tattoos) visible where appropriate

═══════════════════════════════════════════════════════════════

🖼️ BACKGROUND & PRESENTATION:

• Clean NEUTRAL GRAY gradient background (lighter center, darker edges)
• Subtle drop shadow or floor line for grounding
• Professional studio photography lighting setup:
  - Main light: Soft front-facing key light
  - Consistent rim lighting to define silhouettes
  - NO dramatic shadows or mood lighting
• Minimalist, clean aesthetic that puts focus on the character
• Optional: Subtle grid lines or measurement guides for scale reference

═══════════════════════════════════════════════════════════════

📋 CHARACTER TECHNICAL SPECIFICATION:

${fullCharacterDescription}

═══════════════════════════════════════════════════════════════

🎭 ARTISTIC STYLE REQUIREMENTS:

**TARGET STYLE:** ${projectStyle}

STYLE AUTHENTICITY CHECKLIST:
✓ All materials, textures, and finishes align with ${projectStyle} aesthetic
✓ Color grading matches the visual language of ${projectStyle}
✓ Rendering technique (cel-shaded, painterly, photorealistic) fits ${projectStyle}
✓ Costume design elements are period/genre appropriate
✓ Overall "vibe" and artistic choices scream ${projectStyle}

**Rendering Quality:**
• Production-ready professional quality
• Suitable for use as animation/game development reference
• Print-ready at high DPI
• Clean enough for texture artists to extract color palettes
• Detailed enough for costume fabrication if needed

═══════════════════════════════════════════════════════════════

⚠️ CRITICAL FAILURE POINTS TO AVOID:

❌ Duplicate views (e.g., two front views)
❌ Inconsistent proportions between views
❌ Missing or unclear labels
❌ Accessories that disappear or move between views
❌ Blurry or low-quality rendering
❌ Inconsistent lighting that changes the character's appearance
❌ Anatomical errors (wrong number of joints, impossible poses)
❌ Style breaking (modern sneakers on a medieval knight)
❌ Messy composition with overlapping figures

═══════════════════════════════════════════════════════════════

OUTPUT SPECIFICATIONS:
• Aspect Ratio: 16:9 (widescreen)
• Layout: Horizontal 4-view turnaround
• Quality: Maximum detail and clarity
• Purpose: Production reference for animation/VFX pipeline

Generate a character sheet that would make a AAA studio art director proud.
`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: {
            responseModalities: [Modality.IMAGE],
            imageConfig: {
                aspectRatio: '16:9',
            },
        },
    });
      
    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            return {
                fullBodyFront: part.inlineData.data, // This property now contains the full character sheet image
            };
        }
    }
    throw new Error("Image generation model did not return an image for the character sheet.");
};

export const replaceCharacterFace = async (
  character: Character,
  faceImageB64: string,
  projectStyle: string
): Promise<string> => {
  const ai = getAiClient();

  // Helper function to extract data from data URLs
  const extractData = (dataUrl: string) => {
    const match = dataUrl.match(/^data:(image\/.+);base64,(.+)$/);
    if (!match) throw new Error("Invalid data URL format");
    return { mimeType: match[1], data: match[2] };
  };

  const faceImageData = extractData(faceImageB64);

  const faceImagePart = {
    inlineData: {
      data: faceImageData.data,
      mimeType: faceImageData.mimeType,
    },
  };

  // Enhanced prompt with better blending instructions
  const prompt = `**CHARACTER REGENERATION WITH SEAMLESS FACE INTEGRATION**

You are a master character designer specializing in natural face integration. Regenerate this character's sheet with the NEW FACE seamlessly blended to look like it belongs there naturally.

**ORIGINAL CHARACTER:**
- Name: ${character.name}
- Species: ${character.species}
- Age: ${character.age}
- Core Concept: ${character.coreConcept}

**PHYSICAL APPEARANCE (Maintain Exactly):**
- Height: ${character.physicality.height}
- Build: ${character.physicality.build}
- Posture: ${character.physicality.posture}
- Skin Tone: ${character.physicality.skinToneAndTexture}
- Face Shape: ${character.headAndFace.faceShape}
- Eyes: ${character.headAndFace.eyes}
- Hair: ${character.headAndFace.hairStyleAndColor}
- Expression: ${character.headAndFace.facialExpressionRange}
- Outfit: ${character.attire.primaryOutfit}
- Accessories: ${character.attire.accessories}
- Colors: ${character.attire.colorPalette}

**NEW FACE INTEGRATION REQUIREMENTS:**
1. **Natural Lighting Match:** Analyze the character's typical lighting and apply the same lighting direction, intensity, and quality to the new face
2. **Seamless Skin Tone:** Match the exact skin tone, texture, and undertones from the original character description
3. **Style Consistency:** Render the new face in the exact same artistic style as professional character sheets
4. **Color Harmony:** Ensure the new face's colors blend naturally with the character's overall color palette
5. **Expression Continuity:** Maintain consistent facial expressions across all angles that match the character's personality
6. **Age Consistency:** Make the new face appear the same age as described in the character profile

**CRITICAL BLENDING INSTRUCTIONS:**
- The new face must look like it was always part of this character
- Lighting should cast shadows and highlights that match the original poses
- Skin rendering should have the same texture and quality as the rest of the character
- Colors should harmonize with the character's existing color scheme
- No visible seams, color mismatches, or style inconsistencies
- The face should look completely natural and integrated

**OUTPUT:** Generate a character sheet where the new face looks completely natural and integrated, as if the character was born with that face.

Style: ${projectStyle}

**FORMAT:** 16:9 widescreen character turnaround sheet showing EXACTLY 4 views horizontally: Front, Left, Right, Back. Each view must be full body, same scale, evenly spaced, and clearly labeled. Professional character sheet standards.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [{ text: prompt }, faceImagePart] },
    config: {
      responseModalities: [Modality.IMAGE],
      imageConfig: {
        aspectRatio: '16:9',
      },
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Enhanced face replacement failed");}
// Helper function to preprocess face images for better AI results
export const preprocessFaceImage = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File must be an image'));
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit for face images
      reject(new Error('Face image must be under 10MB'));
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Create canvas for potential resizing/optimization
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        // For face images, we want to maintain aspect ratio but optimize size
        let { width, height } = img;
        const maxDimension = 1024;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height * maxDimension) / width;
            width = maxDimension;
          } else {
            width = (width * maxDimension) / height;
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

export const regenerateCharacterDetails = async (
  baseInfo: { name: string, species: string, age: string, coreConcept: string },
  projectStyle: string,
  seed: number,
): Promise<Omit<Character, 'name'|'species'|'age'|'coreConcept'|'characterSheetB64'|'isGeneratingSheet'|'isReplacingFace'|'isRegeneratingDetails'|'isSyncingDetails'>> => {
  const ai = getAiClient();
  const prompt = `You are an ELITE character designer. Based on the core character identity and visual style, generate a COMPLETE, deeply detailed character profile that brings this character to life.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CORE CHARACTER IDENTITY:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${baseInfo.name}
• Species: ${baseInfo.species}
• Age: ${baseInfo.age}
• Core Concept: ${baseInfo.coreConcept}

🎨 PROJECT VISUAL STYLE: ${projectStyle}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

YOUR TASK: Generate ALL remaining character details with extreme specificity and style-perfect alignment.

REQUIRED DETAIL CATEGORIES:

1. **PHYSICALITY** - How they exist physically in the world
2. **HEAD & FACE** - Facial features and expressions
3. **ATTIRE** - Clothing and accessories (100% authentic to ${projectStyle})
4. **PERSONALITY & MOVEMENT** - How they behave and move
5. **PSYCHOLOGY** - Inner motivations, fears, conflicts
6. **NARRATIVE** - Their story role, arc, and defining moments

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CRITICAL REQUIREMENTS:
✓ Every visual element MUST align with "${projectStyle}" aesthetic
✓ Descriptions should be vivid, specific, and production-ready
✓ Psychological depth that makes them feel like a real person
✓ Narrative elements that serve the story's dramatic potential
✓ Details that suggest a rich backstory without exposition

Return as a JSON object with six categories (exclude core info).`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          physicality: characterPhysicalitySchema,
          headAndFace: characterHeadAndFaceSchema,
          attire: characterAttireSchema,
          personalityAndMovement: characterPersonalityAndMovementSchema,
          psychology: characterPsychologySchema,
          narrative: characterNarrativeSchema,
        },
        required: ["physicality", "headAndFace", "attire", "personalityAndMovement", "psychology", "narrative"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const describeCharacterFromImage = async (
  characterSheetB64: string, // this is a data URL
  baseInfo: { name: string, species: string, age: string, coreConcept: string },
  projectStyle: string,
  seed: number
): Promise<Omit<Character, 'name'|'species'|'age'|'coreConcept'|'characterSheetB64'|'isGeneratingSheet'|'isReplacingFace'|'isRegeneratingDetails'|'isSyncingDetails'>> => {
  const ai = getAiClient();
  
  const promptText = `You are a MASTER character analyst and visual interpreter. Analyze this character sheet image and generate a COMPLETE character profile that syncs perfectly with what you observe.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CORE CHARACTER IDENTITY (For Context):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${baseInfo.name}
• Species: ${baseInfo.species}
• Age: ${baseInfo.age}
• Core Concept: ${baseInfo.coreConcept}

🎨 PROJECT VISUAL STYLE: ${projectStyle}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

YOUR TASK: Generate a complete character description based on the visual evidence.

📋 ANALYSIS REQUIREMENTS:

**VISUAL DETAILS (From Image Evidence):**
1. **Physicality** - Describe exactly what you see: height, build, posture, skin tone, distinguishing marks
2. **Head & Face** - Facial features, eyes, hair, expression range as shown
3. **Attire** - Every visible clothing item, accessory, color with extreme specificity

**INFERRED DETAILS (From Visual Cues):**
4. **Personality & Movement** - Based on pose, expression, attire, infer their personality and how they might move
5. **Psychology** - What do their appearance, posture, and attire suggest about their motivations, fears, conflicts?
6. **Narrative** - Based on their overall design, what role would they play? What arc might they undergo?

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CRITICAL INSTRUCTIONS:
✓ VISUAL ACCURACY: Describe ONLY what you actually see in the image
✓ STYLE ALIGNMENT: Use vocabulary appropriate to "${projectStyle}"
✓ SMART INFERENCE: For non-visual fields, make educated guesses based on visual evidence
✓ PRODUCTION READY: Descriptions should be detailed enough for other artists to work from

Return a JSON object with all six detail categories.`;

  // Extract base64 data and mimeType from data URL
  const match = characterSheetB64.match(/^data:(image\/.+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid character sheet data URL format");
  }
  const mimeType = match[1];
  const imageData = match[2];
  
  const imagePart = {
    inlineData: {
      data: imageData,
      mimeType: mimeType,
    },
  };
  const textPart = { text: promptText };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [imagePart, textPart] },
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          physicality: characterPhysicalitySchema,
          headAndFace: characterHeadAndFaceSchema,
          attire: characterAttireSchema,
          personalityAndMovement: characterPersonalityAndMovementSchema,
          psychology: characterPsychologySchema,
          narrative: characterNarrativeSchema,
        },
        required: ["physicality", "headAndFace", "attire", "personalityAndMovement", "psychology", "narrative"]
      }
    }
  });

  return JSON.parse(response.text);
}


export const generateEstablishingShot = async (
    config: ProjectConfig,
    enhancedPrompt: string,
    seed: number
): Promise<VisualAsset> => {
    const ai = getAiClient();
    const descriptionPrompt = `From this story prompt: "${enhancedPrompt}", describe a single, beautiful, cinematic establishing shot that captures the story's main setting and mood. The description should be detailed and evocative, suitable for an image generation model. Project style is '${config.style}'. Return a JSON object with a single key: "description".`;
    
    const descResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: descriptionPrompt,
        config: {
            seed,
            responseMimeType: "application/json",
            responseSchema: { type: Type.OBJECT, properties: { description: { type: Type.STRING } }, required: ["description"] }
        }
    });
    const { description } = JSON.parse(descResponse.text);

    const imageResponse = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `Photorealistic, cinematic, professional color grading. ${description}. Style: ${config.style}`,
        config: {
            numberOfImages: 1,
            aspectRatio: "16:9"
        }
    });
    
    const imageB64 = imageResponse.generatedImages[0].image.imageBytes;

    return { description, imageB64 };
};

export const generateStylePalette = async (
    config: ProjectConfig,
    enhancedPrompt: string,
    seed: number
): Promise<VisualAsset> => {
    const ai = getAiClient();
    const description = `A style and color palette mood board for a story with the theme "${config.theme}", genre "${config.genre}", and visual style "${config.style}". Abstract, evocative, focusing on textures, colors, and lighting.`;

    const imageResponse = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: description,
        config: {
            numberOfImages: 1,
            aspectRatio: "16:9"
        }
    });
    
    const imageB64 = imageResponse.generatedImages[0].image.imageBytes;

    return { description: `A visual mood board representing the story's ${config.style} style and color palette.`, imageB64 };
};

export const identifyAndGenerateKeyObject = async (
    config: ProjectConfig,
    enhancedPrompt: string,
    seed: number
): Promise<KeyObject> => {
    const ai = getAiClient();
    const identificationPrompt = `From this story prompt: "${enhancedPrompt}", identify the single most important physical object (a prop, a MacGuffin, a key item). Describe it in one sentence. Return a JSON object with keys "name" and "description".`;
    
    const idResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: identificationPrompt,
        config: {
            seed,
            responseMimeType: "application/json",
            responseSchema: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, description: { type: Type.STRING } }, required: ["name", "description"] }
        }
    });
    const { name, description } = JSON.parse(idResponse.text);

    const imageResponse = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `A detailed, high-resolution product shot of a key story item: ${name}. ${description}. The object is isolated on a clean, neutral background. Style: ${config.style}`,
        config: {
            numberOfImages: 1,
            aspectRatio: "1:1"
        }
    });
    
    const imageB64 = imageResponse.generatedImages[0].image.imageBytes;

    return { name, description, imageB64 };
};



// --- Agentic Loop Functions ---

const characterList = (characters: Character[]): string => {
  return characters.map(c => `- ${c.name}: ${c.coreConcept}`).join('\n');
};

export const reasonStep = async (
  config: ProjectConfig,
  enhancedPrompt: string,
  characters: Character[],
  seed: number
): Promise<EpisodePlan> => {
  const ai = getAiClient();
  const prompt = `You are a master storyteller and screenwriter. Your task is to reason about the structure of a story and create a complete episode plan.

Project Configuration:
- Type: ${config.videoType}
- Title: ${config.title}
- Genre: ${config.genre}
- Style: ${config.style}
- Theme: ${config.theme}
- Target Length: ${config.length} minutes

Characters:
${characterList(characters)}

Master Story Prompt:
"${enhancedPrompt}"

Based on all the above, create a detailed episode plan. It must have a classic 3-act structure. Each act must contain multiple scenes. For each scene, provide a title and a detailed descriptive paragraph. The total number of scenes should be appropriate for the target length (e.g., a 5-minute short might have 5-8 scenes).

Return the result as a single JSON object.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: episodePlanSchema,
    }
  });

  return JSON.parse(response.text);
};


export const reflectStep = async (
  plan: EpisodePlan,
  characters: Character[],
  seed: number
): Promise<string> => {
  const ai = getAiClient();
  const prompt = `You are a ruthless, world-class story editor. Your job is to find weaknesses in a story plan.

Characters:
${characterList(characters)}

Current Episode Plan:
${JSON.stringify(plan, null, 2)}

Analyze the plan for pacing issues, plot holes, weak character arcs, or scenes that don't serve the story. Provide a concise, actionable critique in a single paragraph. Focus on the biggest flaw. For example: "The transition from Act 1 to Act 2 is abrupt. The protagonist's motivation for chasing the villain is unclear. We need a scene where the stakes are raised personally for them."`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: { seed }
  });

  return response.text;
}

export const refineStep = async (
  originalPlan: EpisodePlan,
  critique: string,
  characters: Character[],
  seed: number
): Promise<EpisodePlan> => {
  const ai = getAiClient();
  const prompt = `You are a master screenwriter, tasked with refining a story plan based on an editor's critique.

Characters:
${characterList(characters)}

Original Episode Plan:
${JSON.stringify(originalPlan, null, 2)}

Editor's Critique:
"${critique}"

Rewrite the *entire* episode plan, incorporating the feedback from the critique. You can add, remove, or modify scenes to fix the identified problems. Ensure the new plan is stronger, more coherent, and addresses all the editor's concerns.

Return the result as a single JSON object, maintaining the original structure.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      seed,
      responseMimeType: "application/json",
      responseSchema: episodePlanSchema,
    }
  });

  return JSON.parse(response.text);
};

// ENHANCED: Super detailed example with technical precision for VEO3 consistency
const DETAILED_SCENE_EXAMPLE = `{
  "title": "The Glowing Vial",
  "script": "RATIO: 16:9\\nDURATION: 8 seconds\\nSTYLE: Photorealistic, cinematic fantasy\\n\\n=== VISUAL CONSISTENCY LOCK ===\\nCOLOR PALETTE: #2E7D32 (Emerald green), #FFA726 (Amber gold), #64B5F6 (Bioluminescent blue), #8D6E63 (Warm earth)\\nLIGHTING STYLE: Dappled natural light (5000K) mixed with magical bioluminescence (3200K), soft and ethereal\\nCINEMATOGRAPHY: Smooth, flowing movements with wide establishing shots\\nFILM STOCK: Rich saturated colors, slight grain (ISO 400 equivalent), 23.976 fps\\nNEGATIVE PROMPT: Modern objects, technology, urban elements, harsh shadows, flat lighting, overexposed\\n\\n=== CHARACTERS (LOCKED DESCRIPTIONS) ===\\n[CHARACTER_ID: ELARA_PROTAGONIST_001]\\nREFERENCE: Character_Sheet_Elara.jpg\\nName: Elara\\nPhysical Appearance:\\n  - Age: Early 20s (23 years old)\\n  - Height: 5'6\" (168cm)\\n  - Build: Lean, athletic (130 lbs)\\n  - Skin Tone: Fair porcelain with sun-kissed tan (#F5E6D3)\\n  - Hair: Long silver hair (#E8E8E8) intricately braided with small glowing flowers\\nFacial Features:\\n  - Eyes: Striking amber (#FFBF00) with subtle inner glow\\n  - Face Shape: Oval with high cheekbones\\n  - Expression: Determined, alert\\n  - Distinguishing Mark: Small scar above left eyebrow (3mm)\\nClothing (EXACT):  \\n  - Vest: Dark brown leather armor (#3E2723)\\n  - Tunic: Forest-green linen (#2E7D32)\\n  - Bracers: Brown leather on forearms (#5D4037)\\n  - Pants: Dark green (#1B5E20)\\n  - Boots: Weathered brown leather (#4E342E)\\n  - Belt: Leather with brass buckle, 3 pouches\\nMovement Style: Graceful, nimble, silent (trained hunter). Moves with deliberate purpose and confidence.\\n\\n=== CAMERA (TECHNICAL SPECS) ===\\nLENS: 24-70mm zoom lens\\nAPERTURE: f/2.8\\nFOCUS: Deep focus (f/8 equivalent for environment)\\n\\nSHOT BREAKDOWN:\\n0.0s - 2.5s: OPENING SHOT\\n  Type: Wide aerial establishing\\n  Position: 100 feet above canyon, tracking eagle\\n  Movement: Following eagle's flight path, 15mph forward\\n  Framing: Eagle centered, canyon walls in background\\n  \\n2.5s - 4.0s: TRANSITION\\n  Movement: Smooth 45-degree tilt down\\n  Speed: Gradual deceleration\\n  Focus Pull: From eagle to oasis below\\n  \\n4.0s - 6.5s: MAIN SHOT\\n  Type: Medium-wide shot\\n  Position: 10 feet from Elara, eye level (5'6\")\\n  Framing: Elara right of center, tree in background\\n  Movement: Slow push-in (dolly forward 3 feet)\\n  \\n6.5s - 8.0s: CLOSING\\n  Type: Medium close-up\\n  Framing: Elara's face and shoulders, vial visible\\n  Movement: Final slow push to MCU\\n\\n=== ENVIRONMENT (HYPER-SPECIFIC) ===\\nLOCATION: Hidden oasis, canyon floor (GPS metaphor: 36.1699° N, 115.1398° W)\\nDIMENSIONS: 50 feet diameter clearing\\nCANYON WALLS: Towering red-orange sandstone (#CD853F), 300 feet high\\n\\nCENTERPIECE - Ancient Tree:\\n  - Height: 200 feet\\n  - Trunk Diameter: 30 feet\\n  - Bark: Gnarled, deep grooves (#3E2723)\\n  - Branches: Create 150-foot diameter canopy\\n  - Age Appearance: 1000+ years\\n\\nFLORA:\\n  - Bioluminescent Fungi: Soft blue glow (#64B5F6), growing on roots and rocks, size: 2-6 inches\\n  - Glowing Flowers: Amber/gold (#FFA726), 8-12 inches tall, scattered in clusters of 3-5\\n  - Hanging Moss: Silver-green (#B0BEC5) with subtle shimmer\\n  - Ground Cover: Soft emerald moss (#2E7D32), 2 inches thick\\n\\nWATER:\\n  - Stream Width: 3 feet\\n  - Depth: 8 inches (crystal clear)\\n  - Flow Speed: 0.5 mph (gentle)\\n  - Pools: Mirror-still, reflecting canopy\\n  - Water Color: Clear with slight blue tint (#E3F2FD)\\n\\nAMBIENT DETAILS:\\n  - Mist: Rising 2 feet from water surface\\n  - Pollen: Floating particles catching light (1000+ visible)\\n  - Ruins: Ancient stone pillars (#78909C), half-buried, covered in vines\\n\\n=== ACTION SEQUENCE (TIMED) ===\\n[0.0s - 2.5s] Eagle soars through canyon, camera follows\\n[2.5s - 4.0s] Camera tilts down, revealing oasis\\n[4.0s] Elara enters frame from right, walking carefully\\n[4.5s] She approaches stream, eyes fixed on water\\n[5.0s] **CRITICAL ACTION**: Kneels gracefully on moss-covered stones, right knee down first\\n[5.2s] Her reflection appears perfectly in still pool\\n[5.5s] She reaches to belt pouch with right hand\\n[5.8s] Produces ornate vial (2 inches tall, silver #C0C0C0, etched runes glowing faintly)\\n[6.2s] Dips vial into stream, water fills with soft gurgle (audio: ~40dB)\\n[6.5s] Vial emerges, water inside begins glowing blue (#64B5F6)\\n[6.8s] Elara's face transforms:\\n  - Eyes widen (pupils dilate)\\n  - Mouth curves into relieved smile\\n  - Shoulders drop and relax\\n[7.2s] She lifts vial to eye level, watching glow intensify (brightness: 200 lumens)\\n[7.6s] Expression shifts: alert, eyes narrow, head tilts 15 degrees right\\n[7.9s] Eyes dart to shadows (left side of frame)\\n\\n=== LIGHTING (TECHNICAL BREAKDOWN) ===\\nPRIMARY SOURCE:\\n  - Type: Natural sunlight through canopy\\n  - Color Temp: 5000K (golden hour)\\n  - Intensity: 800 lux (dappled)\\n  - Pattern: Dynamic spots and shadows on ground\\n  - Direction: 45-degree angle from top left\\n\\nSECONDARY SOURCE:\\n  - Type: Bioluminescent fungi/plants\\n  - Color Temp: 3200K (cool blue-green)\\n  - Intensity: 50 lux (soft fill)\\n  - Coverage: Shadows and ground level\\n\\nACCENT LIGHTS:\\n  - Amber Flowers: 100 lux, warm highlights on Elara's face\\n  - Glowing Vial: 200 lux at 6.5s, increasing to 300 lux at 7.2s\\n\\nATMOSPHERIC:\\n  - Volumetric Light: Visible beams through canopy gaps (god rays)\\n  - Mist Interaction: Soft diffusion, adds depth\\n  - Particles: Floating pollen catching rim light\\n\\n=== SOUND DESIGN (TECHNICAL SPECS) ===\\nAMBIENT (Background Layer - Volume: -18dB):\\n  - Stream: Gentle gurgling (constant, 40Hz-200Hz)\\n  - Eagle: Distant cry at 1.2s and 7.5s (1500Hz-2000Hz)\\n  - Breeze: Light wind through leaves (200Hz-800Hz, periodic gusts)\\n\\nMAGICAL (Atmospheric Layer - Volume: -24dB):\\n  - Ethereal Hum: Low frequency from glowing plants (80Hz-120Hz, barely perceptible)\\n  - Increases slightly at 6.5s when vial glows\\n\\nFOLEY (Foreground Layer - Volume: -12dB):\\n  [4.0s] Footsteps on moss (soft, muffled)\\n  [5.0s] Knee contacting stone (quiet thud)\\n  [5.5s] Leather pouch opening (fabric rustle)\\n  [5.8s] Vial uncorking (soft pop)\\n  [6.2s] Water filling vial (gentle gurgle, 3-second duration)\\n  [6.5s] Vial emerging (water droplets)\\n  [6.8s] Elara's breath (soft exhale of relief)\\n  [7.6s] Armor creak (slight tension movement)\\n\\nDIALOGUE: None (silent scene)\\n\\n=== TRANSITION MARKERS (VEO3 EXTEND SETUP) ===\\nENDING VISUAL STATE [8.0s]:\\n  - Elara: Standing alert, body turned 30 degrees left\\n  - Right hand: Moving toward sword hilt on left hip\\n  - Expression: Cautious, eyes locked on shadow area\\n  - Vial: Secured in left hand, still glowing\\n  - Camera: Medium close-up, slightly off-center right\\n  \\nENDING AUDIO STATE:\\n  - Background sounds: Fading to -30dB (creating tension)\\n  - New element: Rustling in bushes (left side, 8.0s mark)\\n  - Eagle cry: Cuts off abruptly at 7.8s\\n  \\nCONTINUITY BRIDGE:\\n  - Emotional State: Triumph → Alert → Cautious\\n  - Physical State: Relaxed → Tensed → Ready for action\\n  - Narrative Hook: Unknown presence detected\\n  \\nNEXT SCENE SETUP:\\n  - Visual Hook: Shadows moving at left frame edge (7.9s)\\n  - Audio Hook: Twig snap sound (primed for 8.1s in next scene)\\n  - Camera Prep: Frame allows for reveal from left side\\n  - Lighting Prep: Shadows deepen slightly (threat approach)",
  "continuityNote": "Elara has successfully obtained the magical life-giving water (glowing blue in ornate vial, secured in left hand). Her initial relief transforms into alertness as she senses a hidden presence. She stands ready, right hand moving to weapon, body angled toward detected threat from the left. The peaceful sanctuary atmosphere has shifted to tension. In the next scene, the mysterious presence will reveal itself from the shadows on the left side of the frame."
}`;

export const finalPolishStep = async (
  config: ProjectConfig,
  finalPlan: EpisodePlan,
  characters: Character[],
  visuals: {
    establishingShot: VisualAsset;
    stylePalette: VisualAsset;
    keyObject: KeyObject;
  },
  seed: number
): Promise<Episode> => {
  const ai = getAiClient();
  const totalScenes = finalPlan.acts.flatMap(act => act.scenes).length;
  let sceneCounter = 0;
  let previousSceneEnding: any = null; // Track previous scene's ending for continuity

  const polishedActs = [];

  for (const act of finalPlan.acts) {
    const polishedScenes = [];
    for (const scene of act.scenes) {
      sceneCounter++;
      const isLastScene = sceneCounter === totalScenes;
      const isFirstScene = sceneCounter === 1;
      
      // Generate scene with previous scene's ending state for continuity
      const polishedScene = await regenerateSingleScene(
        config, 
        scene, 
        isLastScene, 
        isFirstScene,
        characters, 
        visuals, 
        previousSceneEnding,
        seed + sceneCounter
      );
      
      polishedScenes.push(polishedScene);
      
      // Store this scene's ending state for the next scene
      if (polishedScene.endingState) {
        previousSceneEnding = polishedScene.endingState;
      }
    }
    polishedActs.push({ title: act.title, scenes: polishedScenes });
  }

  return {
    title: finalPlan.title,
    acts: polishedActs,
  };
};

export const regenerateSingleScene = async (
    config: ProjectConfig,
    scenePlan: ScenePlan,
    isLastScene: boolean,
    isFirstScene: boolean,
    characters: Character[],
    visuals: {
        establishingShot: VisualAsset | null;
        stylePalette: VisualAsset | null;
        keyObject: KeyObject | null;
    },
    previousSceneEnding: any | null,
    seed: number
): Promise<Omit<Scene, 'storyboardImageB64' | 'isVisualizing' | 'isRegeneratingScript' | 'isGeneratingVideo' | 'videoGenerationProgress' | 'videoUri' | 'videoGenerationError'>> => {
    const ai = getAiClient();
    
    // Strip base64 image data to avoid token limit - only send text info
    // Also auto-generate character IDs and include all relevant details
    const charactersWithoutImages = characters.map((char, index) => ({
        characterId: char.characterId || `CHARACTER_${char.name.toUpperCase().replace(/\s+/g, '_')}_${String(index + 1).padStart(3, '0')}`,
        name: char.name,
        species: char.species,
        age: char.age,
        coreConcept: char.coreConcept,
        physicality: char.physicality,
        headAndFace: char.headAndFace,
        attire: char.attire,
        personalityAndMovement: char.personalityAndMovement,
        voiceProfile: char.voiceProfile,
        // Exclude: characterSheetB64, isGeneratingSheet, isReplacingFace, psychology, narrative (too much detail)
    }));
    
    // Also strip base64 data from visual assets - only send descriptions
    const visualDescriptions = {
        establishingShot: visuals.establishingShot?.description || "Not generated.",
        stylePalette: visuals.stylePalette?.description || "Not generated.",
        keyObject: visuals.keyObject ? `${visuals.keyObject.name}: ${visuals.keyObject.description}` : "Not generated."
    };
    
    const prompt = `You are a world-class AI film director and technical cinematographer specializing in VEO3 video generation. Your task is to create a HYPER-CONSISTENT, TECHNICALLY PRECISE scene prompt optimized for VEO3's "extend scene" and "new scene" features.

    **PROJECT DNA (LOCK THESE ACROSS ALL SCENES):**
    - Visual Style: ${config.style}
    - Genre: ${config.genre}
    - Establishing Shot Reference: "${visualDescriptions.establishingShot}"
    - Color Palette Reference: "${visualDescriptions.stylePalette}"
    - Key Object Reference: "${visualDescriptions.keyObject}"
    
    **SCENE TO GENERATE:**
    - Title: ${scenePlan.title}
    - Description: ${scenePlan.description}
    ${isFirstScene ? '- **THIS IS THE OPENING SCENE** - Set up the world and establish visual style' : ''}
    ${isLastScene ? '- **THIS IS THE FINAL SCENE** - Ensure proper narrative closure' : ''}
    
    ${previousSceneEnding ? `**PREVIOUS SCENE ENDING (FOR CONTINUITY):**
    The previous scene ended with:
    - Visual State: ${previousSceneEnding.visualState}
    - Audio State: ${previousSceneEnding.audioState}
    - Emotional State: ${previousSceneEnding.emotionalState}
    - Duration: ${previousSceneEnding.timestamp}s
    
    **IMPORTANT**: Your scene should START from this exact state for seamless VEO3 "extend scene" capability.
    - Opening frame should match the previous ending frame
    - Character positions/poses should continue from previous scene
    - Lighting and color palette should remain consistent
    - Audio should transition smoothly from previous levels
    ` : ''}
    
    **CHARACTER DATABASE (LOCKED DESCRIPTIONS):**
    ${JSON.stringify(charactersWithoutImages, null, 2)}
    
    **CRITICAL**: Each character already has a CHARACTER_ID. Use these EXACT IDs in your scene.
    Extract and use HEX CODES from their descriptions for all colors (skin, eyes, hair, outfit).
    If a character description doesn't have hex codes yet, INFER and ADD them based on the text descriptions.
    
    **CRITICAL INSTRUCTIONS FOR VEO3 CONSISTENCY:**
    
    1. **VISUAL CONSISTENCY LOCK (TOP OF SCRIPT):**
       - RATIO: Always 16:9
       - DURATION: Estimate scene length in seconds (typically 5-10s)
       - STYLE: Specific visual style description
       - COLOR PALETTE: Use HEX CODES (#RRGGBB) with color names - e.g., "#2E7D32 (Emerald green)"
       - LIGHTING STYLE: Include Kelvin color temperature (e.g., "5000K natural light")
       - CINEMATOGRAPHY: Camera movement patterns, lens choices, shot preferences
       - FILM STOCK: ISO equivalent, frame rate (23.976 fps), grain level
       - NEGATIVE PROMPT: List what to AVOID (modern objects, wrong styles, etc.)
       - These MUST match across ALL scenes for seamless transitions
    
    2. **CHARACTER FIDELITY (LOCKED SECTIONS):**
       For EACH character in the scene, create a LOCKED DESCRIPTION block:
       - **CHARACTER_ID**: Unique ID (e.g., "PROTAGONIST_001", "VILLAIN_TENOR_001")
       - **REFERENCE**: Note character sheet reference (e.g., "Character_Sheet_[Name].jpg")
       - **Name**: Exact, consistent spelling
       - **Physical Appearance**: With HEX CODES
         • Age (exact years if possible)
         • Height (feet/inches AND cm)
         • Build (with weight if relevant)
         • Skin Tone: Description AND hex code (e.g., "#F5E6D3 fair porcelain")
         • Hair: Style, length AND hex code (e.g., "#E8E8E8 silver")
       - **Facial Features**: With HEX CODES for eye color
         • Eyes: Color with hex (e.g., "#FFBF00 amber")
         • Face shape, distinguishing marks (exact position and size)
       - **Clothing (EXACT with HEX CODES)**:
         • Each item: Description, material, color name AND hex code
         • Example: "Tunic: Forest-green linen (#2E7D32)"
       - **Movement Style**: Specific gait, mannerisms, energy level
       → These descriptions MUST be IDENTICAL across all scenes where character appears
       → Hex codes ensure color consistency in VEO3
    
    3. **CAMERA (TECHNICAL SPECS & TIMED BLOCKING):**
       **Technical Specs:**
       - LENS: Type and focal length (e.g., "24-70mm zoom", "100mm telephoto")
       - APERTURE: f-stop (e.g., "f/2.8", "f/2.2")
       - FOCUS: Depth of field notes (e.g., "Deep focus f/8", "Shallow DOF")
       
       **Shot Breakdown with TIMESTAMPS:**
       [0.0s - 2.5s] OPENING SHOT:
         - Type: (e.g., "Wide aerial establishing")
         - Position: Exact camera position and height
         - Movement: Speed and direction
         - Framing: What's in frame
       
       [2.5s - 4.0s] TRANSITION:
         - Movement: Camera motion with degrees/speed
         - Focus Pull: If applicable
       
       [4.0s - 6.5s] MAIN SHOT:
         - Type: Shot name (e.g., "Medium-wide")
         - Framing: Composition details
         - Movement: Any dolly/pan/tilt
       
       [6.5s - end] CLOSING:
         - Final framing and position
       → Timestamps help VEO3 understand exact timing for extends
    
    4. **ENVIRONMENT (HYPER-SPECIFIC WITH MEASUREMENTS & HEX CODES):**
       - LOCATION: Broad setting with dimensions (e.g., "50 feet diameter clearing")
       - CENTERPIECE: Main feature with exact measurements
         • Height, width, diameter in feet/meters
         • Colors with hex codes
         • Material descriptions
       - FLORA/PROPS: With hex codes and sizes
         • Each element: Name, color hex, size, quantity, placement
         • Example: "Bioluminescent fungi (#64B5F6), 2-6 inches, growing on roots"
       - WATER/WEATHER: Specific measurements
         • Water: Width, depth, flow speed, color hex
         • Weather: Temperature, visibility, conditions
       - AMBIENT DETAILS: Quantified elements
         • Example: "1000+ visible pollen particles"
       → Precise specs ensure environment consistency across scenes
    
    5. **ACTION SEQUENCE (TIMED, NUMBERED BEATS):**
       List actions with PRECISE TIMESTAMPS:
       [0.0s] Action 1: Description
       [2.5s] Action 2: Description
       [5.0s] **CRITICAL ACTION**: Emphasize key moments
       [5.5s] Action 3: With specific details (which hand, direction, speed)
       
       Include for each beat:
       - Exact timing in seconds
       - Atomic, clear actions
       - Object interactions (which hand, exact placement)
       - Emotional/physical reactions
       - **CRITICAL** markers for must-be-exact moments
       → Timestamps allow VEO3 to extend scenes at specific moments
    
    6. **LIGHTING (TECHNICAL BREAKDOWN WITH MEASUREMENTS):**
       PRIMARY SOURCE:
       - Type: Light source name
       - Color Temp: Kelvin value (e.g., "5000K")
       - Intensity: Lux measurement (e.g., "800 lux")
       - Direction: Angle and position (e.g., "45-degree from top left")
       - Pattern: Light pattern on subjects
       
       SECONDARY SOURCE:
       - Same specs as primary
       
       ACCENT LIGHTS:
       - Individual accent sources with lux values
       
       ATMOSPHERIC:
       - Volumetric effects, fog, mist interactions
       
       → Include lux values and Kelvin temps for exact lighting replication
    
    7. **SOUND DESIGN (TECHNICAL AUDIO SPECS):**
       AMBIENT (Background Layer):
       - Volume: dB level (e.g., "-18dB")
       - Elements: Sound name, frequency range, timing
       - Example: "Stream gurgling (40Hz-200Hz, constant)"
       
       MAGICAL/SFX (Atmospheric Layer):
       - Volume: dB level
       - Frequency: Hz range
       - Description and timing
       
       FOLEY (Foreground Layer):
       - Volume: dB level (e.g., "-12dB")
       - [Timestamp] Action sound: Description
       - Example: "[5.0s] Knee contacting stone (quiet thud)"
       
       DIALOGUE (if present):
       - Volume: Peak dB (e.g., "-6dB to -10dB")
       - Start time in seconds
       - Voice profile with frequency specs
       
       → Technical audio specs help maintain consistent sound across scenes
    
    8. **TRANSITION MARKERS (CRITICAL FOR VEO3 EXTEND):**
       ENDING VISUAL STATE [final timestamp]:
       - Character positions: Exact placement, angles, poses
       - Character states: Hand positions, facial expressions
       - Objects: What's held, where positioned
       - Camera: Final framing and position
       
       ENDING AUDIO STATE:
       - Background levels: Final dB levels
       - New elements: Sounds starting at scene end
       - Cuts/fades: What stops abruptly
       
       CONTINUITY BRIDGE:
       - Emotional arc: Start emotion → End emotion
       - Physical state: Any changes in position/status
       - Narrative hook: Unresolved element
       
       NEXT SCENE SETUP:
       - Visual hook: Element at frame edge, motion starting
       - Audio hook: Sound primed for next scene (e.g., "Twig snap at 8.1s")
       - Camera prep: Frame allows for next reveal
       - Lighting prep: Any changes beginning
       
       → These precise ending states enable perfect VEO3 scene extensions
    
    9. **CONTINUITY NOTE (NARRATIVE BRIDGE):**
       - 2-3 sentences describing:
         a) What was accomplished in this scene
         b) Current emotional/physical state of characters
         c) Specific setup for next scene (visual hook, unresolved tension)
       ${isLastScene ? '- For FINAL scene: Describe resolution and aftermath' : ''}
    
    **EXAMPLE OF PERFECT FORMAT:**
    ${DETAILED_SCENE_EXAMPLE}
    
    **NOW GENERATE:**
    Create the complete JSON for scene "${scenePlan.title}" following the EXACT format above.
    
    **MANDATORY REQUIREMENTS:**
    ✓ Include ALL section headers in order:
      1. VISUAL CONSISTENCY LOCK (with hex codes, Kelvin temps, negative prompts)
      2. CHARACTERS (with CHARACTER_ID, hex codes for all colors)
      3. CAMERA (with lens specs, aperture, timestamped shot breakdown)
      4. ENVIRONMENT (with measurements, hex codes, quantities)
      5. ACTION SEQUENCE (with precise timestamps [X.Xs])
      6. LIGHTING (with lux values, Kelvin temps, directions)
      7. SOUND DESIGN (with dB levels, Hz ranges, timestamps)
      8. TRANSITION MARKERS (ending states, next scene setup)
    
    ✓ Make character descriptions IDENTICAL to any previous appearances
    ✓ Use HEX CODES for ALL colors (characters, environment, lighting)
    ✓ Include technical measurements (height in ft/cm, lux, Kelvin, dB, Hz)
    ✓ Add precise timestamps for all actions and camera movements
    ✓ Mark critical actions with **CRITICAL ACTION** or **CRITICAL ACCURACY**
    ✓ Ensure transition markers set up perfect VEO3 scene extension
    ✓ Write 2-3 sentence continuity note as narrative bridge
    
    **IMPORTANT - ALSO GENERATE THESE TOP-LEVEL FIELDS:**
    - "duration": Estimated scene length in seconds (number)
    - "endingVisualState": Precise final frame description (character positions, angles, camera)
    - "endingAudioState": Final sound state with dB levels
    - "endingEmotionalState": Character emotional states at end
    
    These fields enable perfect scene-to-scene continuity for VEO3 extends.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            seed,
            responseMimeType: "application/json",
            responseSchema: sceneSchema,
        }
    });

    const sceneData = JSON.parse(response.text);
    
    // Construct ending state for next scene
    const endingState = sceneData.duration && sceneData.endingVisualState ? {
        visualState: sceneData.endingVisualState,
        audioState: sceneData.endingAudioState || "Standard levels",
        emotionalState: sceneData.endingEmotionalState || "Neutral",
        timestamp: sceneData.duration
    } : null;
    
    return {
        title: sceneData.title,
        script: sceneData.script,
        continuityNote: sceneData.continuityNote,
        duration: sceneData.duration,
        endingState: endingState,
        previousSceneEnding: previousSceneEnding
    };
};


export const generateSceneImage = async (
  sceneScript: string,
  projectStyle: string
): Promise<string> => {
  const ai = getAiClient();
  const prompt = `Generate a single, beautiful, cinematic still frame that perfectly represents the following detailed scene script. The image should capture the key moment, emotion, and environment described.
  
  Style: ${projectStyle}.
  
  Scene Script:
  ${sceneScript}`;

  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt,
    config: {
      numberOfImages: 1,
      aspectRatio: "16:9"
    }
  });
  
  return response.generatedImages[0].image.imageBytes;
};

export const generateSceneVideo = async (
  sceneScript: string,
  onProgress: (message: string) => void
): Promise<string> => {
  onProgress('Initializing video generation...');
  // Use a new client instance for each call to ensure the latest API key is used.
  const ai = getAiClient();
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: sceneScript,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });
  
  let checkCount = 0;
  while (!operation.done) {
    checkCount++;
    onProgress(`Processing... (Est. 1-2 mins) [Check ${checkCount}]`);
    await new Promise(resolve => setTimeout(resolve, 10000)); // Poll every 10 seconds
    // @ts-ignore - operation object is compatible
    operation = await ai.operations.getVideosOperation({operation: operation});
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error("Video generation completed, but no download link was provided.");
  }

  onProgress('Generation complete.');
  return downloadLink;

  
};    