
import { GoogleGenAI, Modality } from "@google/genai";
import { GeneratedImage, ModificationType } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const PROMPT_STYLES = [
  { 
    id: "close-up", 
    prompt: "Generate the image as a high-resolution close-up shot focusing on the new design details on the vehicle body." 
  },
  { 
    id: "motion-blur", 
    prompt: "Generate the image with a motion blur effect, as if the vehicle is speeding on a race track. A driver wearing a full-face helmet should be visible inside." 
  },
  { 
    id: "face-off", 
    prompt: "Generate the image in a 'face-off' style, a dramatic and aggressive head-on shot on a dark, moody background." 
  },
  { 
    id: "model-pose", 
    prompt: "Generate the image featuring a beautiful, cute, and sexy East Asian model dressed like a stylish umbrella girl, posing proudly next to the vehicle." 
  },
];

const REPAINT_PROMPT_STYLES = [
  { 
    id: "front-quarter", 
    prompt: "Generate a high-resolution 3/4 front view of the vehicle against a clean, minimalist background, showcasing the new design on the hood and side panels under bright, studio lighting." 
  },
  { 
    id: "side-profile", 
    prompt: "Generate a dynamic side profile shot of the vehicle, emphasizing the flow of the design along the entire body. The vehicle should look clean and polished." 
  },
  { 
    id: "rear-quarter", 
    prompt: "Generate an elegant 3/4 rear view, highlighting how the design wraps around the back and integrates with the vehicle's lines, especially on the trunk and bumper." 
  },
  { 
    id: "action-shot", 
    prompt: "Generate a photorealistic action shot of the vehicle on a scenic road or track, with lighting that accentuates the colors and details of the new paint design."
  },
];

const fileToGenerativePart = (base64Data: string, mimeType: string) => {
  // Ensure we only pass the base64 data itself, not the data URI prefix
  const pureBase64 = base64Data.startsWith('data:') ? base64Data.split(',')[1] : base64Data;
  return {
    inlineData: {
      data: pureBase64,
      mimeType,
    },
  };
};

const getBasePrompt = (modType: ModificationType, hasStyleImage: boolean): string => {
    let instruction = `You are an expert vehicle modification visualizer. Your task is to modify the primary vehicle image according to the user's request. The result must be photorealistic and seamlessly integrated.`;

    switch (modType) {
        case ModificationType.ReplacePart:
            if (hasStyleImage) {
                 return `${instruction} The user wants to REPLACE a part. Take the primary vehicle (first image) and identify the part that corresponds to the part in the reference image (second image). Replace ONLY that part. The rest of the vehicle, including its color and other parts, MUST REMAIN UNCHANGED.`;
            }
            return `${instruction} The user wants to REPLACE a part. Take the primary vehicle in the image and replace a part on it based on the user's text description (which may be a URL). You must interpret the description to identify and apply the new part. The rest of the vehicle, including its color and other parts, MUST REMAIN UNCHANGED.`;
        case ModificationType.AddAccessory:
            if (hasStyleImage) {
                return `${instruction} The user wants to ADD an accessory. Take the primary vehicle (first image) and add the accessory from the reference image (second image) in a logical and aesthetically pleasing position. The original vehicle, its color, and existing parts MUST REMAIN UNCHANGED, except for the addition.`;
            }
            return `${instruction} The user wants to ADD an accessory. Take the primary vehicle in the image and add an accessory to it based on the user's text description (which may be a URL). You must interpret the description to identify and apply the new accessory. The original vehicle, its color, and existing parts MUST REMAIN UNCHANGED.`;
        case ModificationType.RemovePart:
            return `${instruction} The user wants to REMOVE a part. Take the primary vehicle in the image and remove the part specified in the user's text description. Intelligently fill in the space where the part was removed to look natural (e.g., a smooth trunk lid if a spoiler is removed). The rest of the vehicle MUST REMAIN UNCHANGED.`;
        default:
            return `You are a vehicle modification visualizer.`;
    }
}


export const generatePartModificationImages = async (
  modificationType: ModificationType,
  vehicleBase64: string,
  styleBase64: string | null,
  description?: string,
): Promise<GeneratedImage[]> => {
  const model = 'gemini-2.5-flash-image';
  const successfulImages: GeneratedImage[] = [];

  const hasStyleImage = !!styleBase64;
  const basePrompt = getBasePrompt(modificationType, hasStyleImage);
  
  const vehiclePart = fileToGenerativePart(vehicleBase64, 'image/jpeg');
  const stylePart = styleBase64 ? fileToGenerativePart(styleBase64, 'image/png') : null;


  for (const style of PROMPT_STYLES) {
    let textPrompt = basePrompt;
    if (!hasStyleImage && description) {
        textPrompt += ` The user's instruction is: "${description}".`;
    }
    textPrompt += ` The specific scene should be: ${style.prompt}.`;

    const parts = [
      vehiclePart,
      ...(stylePart ? [stylePart] : []),
      { text: textPrompt },
    ].sort(() => 0.5 - Math.random()); // randomize order to see if it helps model focus

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
            const base64ImageBytes = imagePart.inlineData.data;
            successfulImages.push({
                id: `${style.id}-${Date.now()}`,
                src: `data:image/png;base64,${base64ImageBytes}`,
                promptStyle: style.id,
            });
        } else {
             console.warn(`No image data returned for style: ${style.id}`);
        }
    } catch (error) {
        console.error(`Error generating image for style ${style.id}:`, error);
        // Continue to the next image even if one fails
    }
  }

  if (successfulImages.length === 0) {
      throw new Error("All image generations failed. This could be due to rate limiting or an issue with the API. Please try again later.");
  }

  return successfulImages;
};

export const generateRepaintVisualizations = async (
  paintType: string,
  paintStyle: string,
  styleBase64: string | null,
  designDescription: string,
  vehicleBase64: string,
): Promise<GeneratedImage[]> => {
    const model = 'gemini-2.5-flash-image';
    const successfulImages: GeneratedImage[] = [];

    let basePrompt = `You are an expert vehicle modification visualizer. Your task is to repaint the provided vehicle image according to the user's specifications. The result must be photorealistic and seamlessly integrated. Do NOT change the vehicle's shape, model, or core structure, only apply the new paint/livery.
    - Paint Type / Finish: ${paintType}
    - Overall Style: ${paintStyle}`;
    
    if (designDescription) {
        basePrompt += `\n- User Description: "${designDescription}"`;
    }
    if (styleBase64) {
        basePrompt += `\n- Visual Reference: The design should be a 100% accurate visual replication of the provided design reference image, adapted to the specified paint type and style and applied to the vehicle.`;
    }

    const vehiclePart = fileToGenerativePart(vehicleBase64, 'image/jpeg');
    
    for (const style of REPAINT_PROMPT_STYLES) {
        let textPrompt = `${basePrompt}\n- Final Scene: ${style.prompt}`;
        
        const requestParts = [
             ...(styleBase64 ? [fileToGenerativePart(styleBase64, 'image/jpeg')] : []),
             vehiclePart,
             { text: textPrompt },
        ];
        
        try {
            const response = await ai.models.generateContent({
                model: model,
                contents: { parts: requestParts },
                config: {
                    responseModalities: [Modality.IMAGE],
                },
            });
            const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
            if (imagePart && imagePart.inlineData) {
                const base64ImageBytes = imagePart.inlineData.data;
                successfulImages.push({
                    id: `${style.id}-${Date.now()}`,
                    src: `data:image/png;base64,${base64ImageBytes}`,
                    promptStyle: style.id,
                });
            }
        } catch(error) {
            console.error(`Error generating repaint visual for style ${style.id}:`, error);
        }
    }

    if (successfulImages.length === 0) {
        throw new Error("All visual generations failed. Please check your inputs and try again.");
    }
    
    return successfulImages;
}

export const generatePrintablePattern = async (
  modifiedVehicleBase64: string,
  originalVehicleBase64: string,
): Promise<GeneratedImage> => {
    const model = 'gemini-2.5-flash-image';
    
    const prompt = `You are an expert vehicle wrap kit designer. You will be given two images:
1. The primary image showing the VEHICLE WITH THE FINAL DESIGN APPLIED.
2. A secondary image showing the ORIGINAL, UNMODIFIED VEHICLE.

Your task is to create a professional, print-ready 2D wrap kit layout based on these images.

Follow these steps precisely:
1.  **Analyze the Design:** Carefully examine the design, colors, and graphics on the modified vehicle (first image).
2.  **Analyze the Vehicle Shape:** Use the original, unmodified vehicle (second image) to understand its specific body panels, curves, and contours.
3.  **Deconstruct and Flatten:** Mentally deconstruct the design and map it onto the flattened, 2D shapes of the vehicle's main body panels (e.g., hood, front bumper, fenders, doors, roof, rear bumper, trunk/tailgate, side skirts).
4.  **Create the Layout:** Arrange all the flattened design panels logically onto a single image with a neutral light grey background. This is the final wrap kit that will be printed. The layout should resemble a professional decal sheet. Ensure the design flows correctly from one panel to the next where applicable.

The final output image MUST ONLY contain the flattened 2D design panels arranged for printing. DO NOT include the car itself or any other objects in the final image. The result should be a clean, high-resolution blueprint of the vehicle's wrap.`;

    const modifiedVehiclePart = fileToGenerativePart(modifiedVehicleBase64, 'image/png');
    const originalVehiclePart = fileToGenerativePart(originalVehicleBase64, 'image/jpeg');

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [modifiedVehiclePart, originalVehiclePart, { text: prompt }] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
            const base64ImageBytes = imagePart.inlineData.data;
            return {
                id: `pattern-${Date.now()}`,
                src: `data:image/png;base64,${base64ImageBytes}`,
                promptStyle: `printable-pattern`,
            };
        } else {
            throw new Error("No image data returned for the printable pattern.");
        }
    } catch(error) {
        console.error(`Error generating printable pattern:`, error);
        throw new Error("Failed to generate the printable design pattern.");
    }
}