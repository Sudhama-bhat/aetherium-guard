import React, { useState, useEffect, useCallback } from 'react';
import { generateVideoFromImage } from '../../services/aiService';
import { VeoGenerationStatus } from '../../types';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../LoadingSpinner';

interface VeoCreatorGameProps {
  onComplete: () => void;
}

const VeoCreatorGame: React.FC<VeoCreatorGameProps> = ({ onComplete }) => {
    const [apiKeySelected, setApiKeySelected] = useState(false);
    const [image, setImage] = useState<{ file: File; base64: string; } | null>(null);
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [status, setStatus] = useState<VeoGenerationStatus>(VeoGenerationStatus.IDLE);
    const [pollingMessage, setPollingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const navigate = useNavigate();

    const checkApiKey = useCallback(async () => {
        try {
            if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
                setApiKeySelected(true);
            } else {
                setApiKeySelected(false);
            }
        } catch (e) {
            console.error("aistudio not available, running in mock mode.", e);
            setApiKeySelected(true); // Assume ok in mock/dev environment
        }
    }, []);
    
    useEffect(() => {
        checkApiKey();
    }, [checkApiKey]);

    const handleSelectKey = async () => {
        try {
            if (window.aistudio) {
                await window.aistudio.openSelectKey();
                // FIX: Assume success to avoid race condition where hasSelectedApiKey() might not be updated immediately.
                setApiKeySelected(true);
            }
        } catch (e) {
            setError("Could not open the API Key selection dialog.");
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const base64 = (event.target?.result as string).split(',')[1];
                setImage({ file, base64 });
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleGenerate = async () => {
        if (!image || !prompt) {
            setError("Please upload an image and provide a prompt.");
            return;
        }
        
        setError(null);
        setVideoUrl(null);
        setStatus(VeoGenerationStatus.GENERATING);
        setPollingMessage("Starting the creative engine...");
        
        try {
            const url = await generateVideoFromImage(prompt, image.base64, image.file.type, aspectRatio, setPollingMessage);
            setVideoUrl(url);
            setStatus(VeoGenerationStatus.SUCCESS);
        } catch (err: any) {
            console.error(err);
             if (err.message?.includes("Requested entity was not found")) {
                setError("Generation failed. Your API key might be invalid. Please try selecting a different key.");
                setApiKeySelected(false); // Reset key state
            } else {
                setError(err.message || "An unknown error occurred during video generation.");
            }
            setStatus(VeoGenerationStatus.ERROR);
        }
    };

    if (!apiKeySelected) {
        return (
             <div className="w-full max-w-2xl p-8 bg-gray-800/60 backdrop-blur-md rounded-2xl border border-pink-500/30 shadow-2xl shadow-pink-900/50 flex flex-col items-center text-center animate-fade-in">
                <h1 className="text-3xl font-orbitron text-pink-300 mb-4">VEO Vision Creator</h1>
                <p className="text-gray-300 mb-6">This tool requires a valid API key with the Veo API enabled. Please select your key to proceed. <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-pink-400 underline">Learn about billing</a>.</p>
                <button onClick={handleSelectKey} className="bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 px-6 rounded-lg transition-transform duration-200 hover:scale-105">
                    Select API Key
                </button>
                 {error && <p className="text-red-400 mt-4">{error}</p>}
             </div>
        )
    }

    return (
        <div className="w-full max-w-4xl p-6 bg-gray-800/60 backdrop-blur-md rounded-2xl border border-pink-500/30 shadow-2xl shadow-pink-900/50 flex flex-col animate-fade-in">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-orbitron text-pink-300">VEO Vision Creator</h1>
                <button onClick={onComplete} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg text-sm">Back to Dashboard</button>
            </div>

            <div className="grid md:grid-cols-2 gap-6 flex-grow">
                {/* Left Panel: Inputs */}
                <div className="flex flex-col space-y-4">
                     <div>
                        <label className="block mb-2 text-sm font-medium text-gray-300">1. Upload Starting Image</label>
                        <input type="file" accept="image/*" onChange={handleFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-pink-800 file:text-pink-200 hover:file:bg-pink-700"/>
                        {image && <img src={`data:${image.file.type};base64,${image.base64}`} alt="Preview" className="mt-4 rounded-lg max-h-40" />}
                     </div>
                     <div>
                        <label className="block mb-2 text-sm font-medium text-gray-300">2. Describe the Video</label>
                        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g., 'The image comes to life, a gentle breeze rustles the leaves.'" className="w-full h-24 bg-gray-900 p-2 rounded-md border border-gray-700 text-white"/>
                     </div>
                     <div>
                         <label className="block mb-2 text-sm font-medium text-gray-300">3. Choose Aspect Ratio</label>
                         <div className="flex gap-2">
                            <button onClick={() => setAspectRatio('16:9')} className={`py-2 px-4 rounded-lg text-sm font-semibold transition-colors ${aspectRatio === '16:9' ? 'bg-pink-600 text-white' : 'bg-gray-700 text-gray-300'}`}>Landscape (16:9)</button>
                            <button onClick={() => setAspectRatio('9:16')} className={`py-2 px-4 rounded-lg text-sm font-semibold transition-colors ${aspectRatio === '9:16' ? 'bg-pink-600 text-white' : 'bg-gray-700 text-gray-300'}`}>Portrait (9:16)</button>
                         </div>
                     </div>
                      <button onClick={handleGenerate} disabled={status === VeoGenerationStatus.GENERATING || !image || !prompt} className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
                        Generate Video
                     </button>
                </div>
                {/* Right Panel: Output */}
                <div className="bg-gray-900/50 rounded-lg p-4 flex items-center justify-center min-h-[300px]">
                    {status === VeoGenerationStatus.GENERATING && <LoadingSpinner message={pollingMessage} />}
                    {status === VeoGenerationStatus.SUCCESS && videoUrl && (
                        <video src={videoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-lg" />
                    )}
                     {status === VeoGenerationStatus.ERROR && <p className="text-red-400 text-center">{error}</p>}
                     {status === VeoGenerationStatus.IDLE && <p className="text-gray-400">Your generated video will appear here.</p>}
                </div>
            </div>
        </div>
    );
};

export default VeoCreatorGame;
