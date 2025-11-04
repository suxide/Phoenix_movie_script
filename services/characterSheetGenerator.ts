// services/characterSheetGenerator.ts

import { Character, CharacterImages } from '../types';

// The canvas width is fixed, height will be dynamic.
const SHEET_WIDTH = 1920; // Increased for higher resolution
const PADDING = 80; // Increased padding for better spacing
const HEADER_HEIGHT = 160; // Height for the name section at top
const VIEW_PADDING = 40; // Padding between views

// Studio background colors
const BG_GRADIENT_START = "#f5f5f5"; // Lighter, more professional center
const BG_GRADIENT_END = "#e0e0e0"; // Subtler edge gradient
const HEADER_BG = "#333333"; // Dark background for header

// Text styling
const TITLE_FONT = "bold 72px 'Arial Black', sans-serif";
const SUBTITLE_FONT = "500 36px Arial, sans-serif";
const TEXT_COLOR = "#FFFFFF";

const loadImage = (base64: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `data:image/png;base64,${base64}`;
    });
};

/**
 * Composites the final character sheet image.
 * 
 * --- "POST-PRODUCTION" PROCESS ---
 * 1.  The AI generates a 16:9 widescreen character turnaround sheet with
 *     4 full-body views: Front, Left, Right, Back
 * 2.  This function takes that generated sheet.
 * 3.  It dynamically sizes a canvas to match the sheet's aspect ratio.
 * 4.  It draws the AI's sheet onto the canvas.
 * 5.  It adds a professional, high-contrast name label at the top.
 * This enhances the AI's output with a clean, consistent branding element.
 */
export const generateSheet = async (character: Character, images: CharacterImages): Promise<string> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        throw new Error("Could not get canvas context");
    }

    if (images.fullBodyFront) {
        const charSheetImg = await loadImage(images.fullBodyFront);
        
        // Calculate dimensions including the header area
        const aspectRatio = charSheetImg.height / charSheetImg.width;
        const viewsHeight = Math.round(SHEET_WIDTH * aspectRatio);
        const totalHeight = viewsHeight + HEADER_HEIGHT;
        
        // Set canvas dimensions
        canvas.width = SHEET_WIDTH;
        canvas.height = totalHeight;
        
        // Fill background
        ctx.fillStyle = BG_GRADIENT_END;
        ctx.fillRect(0, 0, SHEET_WIDTH, totalHeight);

        // Create dark header background
        ctx.fillStyle = HEADER_BG;
        ctx.fillRect(0, 0, SHEET_WIDTH, HEADER_HEIGHT);

        // Draw the character sheet below the header
        ctx.drawImage(charSheetImg, 0, HEADER_HEIGHT, SHEET_WIDTH, viewsHeight);

        // Add character information in the header
        const titleText = character.name.toUpperCase();
        const subtitleText = `${character.species} • ${character.age}`;
        
        // Setup text rendering
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        
        // Draw title and subtitle on the right side of header
        const textRightEdge = SHEET_WIDTH - PADDING;
        
        // Draw main title
        ctx.font = TITLE_FONT;
        ctx.fillStyle = TEXT_COLOR;
        ctx.fillText(titleText, textRightEdge, HEADER_HEIGHT * 0.4);
        
        // Draw subtitle
        ctx.font = SUBTITLE_FONT;
        ctx.fillText(subtitleText, textRightEdge, HEADER_HEIGHT * 0.7);

        // The character sheet is now complete
        // No need to add labels as they are included in the generated image
    } else {
        // Fallback for no image, though this state should not be reachable
        // if the function is called correctly.
        canvas.width = SHEET_WIDTH;
        canvas.height = Math.round(SHEET_WIDTH * (9/16)); // Default to 16:9 landscape
        ctx.fillStyle = BG_GRADIENT_END;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText('No Image Available', canvas.width/2, canvas.height/2);
    }

    // Return the full data URL (needed for describeCharacterFromImage)
    return canvas.toDataURL('image/png');
};