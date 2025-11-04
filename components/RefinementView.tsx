// components/RefinementView.tsx

import React, { useState } from 'react';
import type { IterationLog, Character, VisualAsset, KeyObject } from '../types';
import Card from './ui/Card';
import Loader from './ui/Loader';
import Button from './ui/Button';
import SheetLoader from './ui/SheetLoader';

// --- Reusable Sub-Components for the New Design ---

const AccordionSection: React.FC<{ title: string; children: React.ReactNode; startOpen?: boolean; highlight?: boolean }> = ({ title, children, startOpen = false, highlight = false }) => {
    const [isOpen, setIsOpen] = useState(startOpen);
    return (
        <div className="border-b border-zinc-800 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex justify-between items-center py-3 text-left text-sm font-semibold transition-all duration-200 px-3 rounded-t-md ${
                    highlight 
                        ? 'text-amber-400 hover:bg-amber-500/10' 
                        : 'text-zinc-300 hover:bg-zinc-800/50'
                }`}
            >
                <span className={highlight ? 'font-bold text-base' : ''}>{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} text-zinc-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && (
                <div className="px-3 pb-5 pt-3 space-y-5 animate-fade-in">
                    {children}
                </div>
            )}
        </div>
    );
};

const EditableField: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; rows?: number; isConcept?: boolean }> = ({ label, value, onChange, rows = 2, isConcept = false }) => {
    return (
        <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">{label}</label>
            <textarea
                value={value}
                onChange={onChange}
                rows={rows}
                className={`w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-colors resize-none placeholder-zinc-600 ${
                    isConcept ? 'font-medium text-base' : ''
                }`}
            />
        </div>
    );
};

const CharacterCard: React.FC<{
    character: Character;
    onReplaceFace: (name: string, file: File) => void;
    onUpdate: (updated: Character) => void;
    onRegenerateDetails: (name: string) => void;
    onGenerateSheet: (name: string) => void;
    onSyncDetails: (name: string) => void;
}> = ({ character, onReplaceFace, onUpdate, onRegenerateDetails, onGenerateSheet, onSyncDetails }) => {
    return (
        <div className="group relative">
            {/* Character Card */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden">
                
                {/* Header */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6">
                    {/* Avatar & Name */}
                    <div className="flex items-center space-x-4">
                        {/* Avatar */}
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/50 shadow-lg bg-white/10 flex items-center justify-center">
                            <span className="text-2xl font-black text-white">{character.name.charAt(0)}</span>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-white mb-1">{character.name}</h3>
                            <div className="flex items-center space-x-2 text-sm text-white/90">
                                <span>{character.species}</span>
                                <span>•</span>
                                <span>Age {character.age}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Core Concept */}
                <div className="p-6 bg-gray-50 dark:bg-zinc-900/50 border-t border-gray-200 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-gray-500 dark:text-zinc-500 uppercase tracking-wide mb-2">Core Concept</p>
                    <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">
                        {character.coreConcept}
                    </p>
                </div>

                {/* Character Sheet Image */}
                <div className="p-6 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800">
                    {character.characterSheetB64 ? (
                        <div className="relative">
                            <img 
                                src={character.characterSheetB64} 
                                alt={`${character.name} character sheet`}
                                className="w-full h-auto rounded-lg shadow-lg border border-gray-200 dark:border-zinc-800"
                            />
                            {(character.isReplacingFace || character.isGeneratingSheet) && (
                                <div className="absolute inset-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center rounded-lg">
                                    <SheetLoader message={character.isReplacingFace ? "Blending face..." : "Generating sheet..."} />
                                </div>
                            )}
                            {/* Download Button */}
                            <a
                                href={character.characterSheetB64}
                                download={`${character.name.replace(/\s+/g, '_')}_character_sheet.png`}
                                className="absolute top-2 right-2 bg-white/90 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-900 text-gray-700 dark:text-gray-300 p-2 rounded-lg shadow-md transition-all duration-200 hover:scale-110"
                                title="Download character sheet"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            </a>
                        </div>
                    ) : (
                        <div className="w-full h-96 bg-gray-100 dark:bg-zinc-900/50 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-zinc-800 relative">
                            {character.isGeneratingSheet ? (
                                <div className="absolute inset-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center rounded-lg">
                                    <SheetLoader message="Generating sheet..." />
                                </div>
                            ) : (
                                <div className="text-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-gray-400 dark:text-zinc-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <p className="text-gray-600 dark:text-zinc-500 font-medium">No character sheet yet</p>
                                    <p className="text-xs text-gray-500 dark:text-zinc-600 mt-1">Use the button below to generate</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Generate Sheet Button */}
                <div className="p-6 bg-gray-50 dark:bg-zinc-900/50 border-t border-gray-200 dark:border-zinc-800">
                    <Button 
                        onClick={() => onGenerateSheet(character.name)} 
                        disabled={character.isGeneratingSheet}
                    >
                        <span className="flex items-center space-x-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>{character.isGeneratingSheet ? 'Generating...' : 'Generate Character Sheet'}</span>
                        </span>
                    </Button>
                </div>
            </div>
        </div>
    );
};

const VisualAssetCard: React.FC<{ asset: VisualAsset | null; title: string; onRegenerate: () => void; isAwaitingApproval: boolean }> = ({ asset, title, onRegenerate, isAwaitingApproval }) => {
    return (
        <div className="group relative bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            <div className="p-3 border-b border-gray-200 dark:border-zinc-800">
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                    {title}
                </h4>
            </div>
            <div className="p-3">
                {/* Image Area with Loading Overlay */}
                <div className="relative">
                    {asset?.imageB64 ? (
                        <>
                            <img src={`data:image/png;base64,${asset.imageB64}`} alt={title} className="w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-zinc-800" />
                            {/* Download Button */}
                            <a
                                href={`data:image/png;base64,${asset.imageB64}`}
                                download={`${title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.png`}
                                className="absolute top-2 right-2 bg-white/90 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-900 text-gray-700 dark:text-gray-300 p-1.5 rounded-lg shadow-md transition-all duration-200 hover:scale-110"
                                title="Download asset"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            </a>
                        </>
                    ) : (
                        <div className="w-full h-32 bg-gray-100 dark:bg-zinc-900/50 rounded-lg flex items-center justify-center border border-dashed border-gray-300 dark:border-zinc-800">
                            <div className="text-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto text-gray-400 dark:text-zinc-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <p className="text-gray-500 dark:text-zinc-600 text-xs">Not generated</p>
                            </div>
                        </div>
                    )}
                    
                    {/* Loading Overlay */}
                    {asset?.isRegenerating && (
                        <div className="absolute inset-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center rounded-lg">
                            <div className="text-center">
                                <div className="w-8 h-8 border-3 border-gray-300 dark:border-zinc-700 border-t-amber-500 rounded-full animate-spin mx-auto mb-2"></div>
                                <p className="text-xs font-medium text-gray-900 dark:text-white">Generating...</p>
                            </div>
                        </div>
                    )}
                </div>
                
                {asset?.description && (
                    <p className="mt-2 text-xs text-gray-600 dark:text-zinc-500 leading-relaxed line-clamp-2">{asset.description}</p>
                )}
                
                {/* Generate Button */}
                <div className="mt-3">
                    <Button 
                        onClick={onRegenerate} 
                        disabled={asset?.isRegenerating}
                        variant="primary"
                        size="normal"
                        className="w-full"
                    >
                        {asset?.isRegenerating ? (
                            <span className="flex items-center justify-center space-x-2">
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Generating...</span>
                            </span>
                        ) : (
                            <span className="flex items-center justify-center space-x-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                <span>{asset?.imageB64 ? 'Regenerate' : 'Generate'}</span>
                            </span>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};

const AgentLogTimeline: React.FC<{ logs: IterationLog[] }> = ({ logs }) => {
    return (
        <div className="space-y-4">
            {logs.map((log, index) => (
                <div key={log.id} className="relative pl-8 pb-4 border-l-2 border-gray-300 dark:border-zinc-800 last:border-l-0">
                    <div className="absolute left-0 top-0 w-4 h-4 bg-white dark:bg-zinc-950 border-2 border-green-500 rounded-full -translate-x-1/2"></div>
                    <div className="bg-gray-50 dark:bg-zinc-950 border border-gray-300 dark:border-zinc-800 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2 text-sm">{log.title}</h4>
                        <pre className="text-xs text-gray-700 dark:text-zinc-400 whitespace-pre-wrap font-mono leading-relaxed">{log.content}</pre>
                    </div>
                </div>
            ))}
            {logs.length === 0 && (
                <p className="text-center text-gray-500 dark:text-zinc-600 py-8 text-sm">Agent logs will appear here as the AI processes your story.</p>
            )}
        </div>
    );
};

// --- Main RefinementView Component ---

interface RefinementViewProps {
    logs: IterationLog[];
    characters: Character[];
    isLoading: boolean;
    loadingMessage: string;
    onReplaceFace: (name: string, file: File) => void;
    onUpdate: (updated: Character) => void;
    onRegenerateDetails: (name: string) => void;
    onGenerateSheet: (name: string) => void;
    onSyncDetails: (name: string) => void;
    enhancedPrompt: string;
    onEnhancedPromptUpdate: (prompt: string) => void;
    establishingShot: VisualAsset | null;
    stylePalette: VisualAsset | null;
    keyObject: KeyObject | null;
    onRegenerateEstablishingShot: () => void;
    onRegenerateStylePalette: () => void;
    onRegenerateKeyObject: () => void;
    isAwaitingVPApproval: boolean;
    onApproveVP: () => void;
}

const RefinementView: React.FC<RefinementViewProps> = (props) => {
    return (
        <div className="min-h-[calc(100vh-120px)] bg-gray-50 dark:bg-transparent">
            {/* Loading Overlay */}
            {props.isLoading && (
                <div className="fixed inset-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-20 h-20 border-4 border-gray-300 dark:border-zinc-800 border-t-amber-500 rounded-full animate-spin mx-auto mb-6"></div>
                        <p className="text-gray-900 dark:text-white font-semibold text-lg mb-2">{props.loadingMessage}</p>
                        <p className="text-gray-600 dark:text-zinc-500 text-sm">AI Engine Processing...</p>
                    </div>
                </div>
            )}

            {/* Workflow Header with Approval */}
            <div className="border-b border-gray-200 dark:border-zinc-800/50 bg-white/30 dark:bg-zinc-900/30 backdrop-blur-sm sticky top-[57px] z-40">
                <div className="max-w-full px-8 py-5">
                    <div className="flex items-center justify-between">
                        {/* Left: Title */}
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center border border-amber-500/30 dark:border-amber-500/30">
                                <span className="text-amber-500 font-bold text-sm">3</span>
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-gray-900 dark:text-white">Director's Hub</h1>
                                <p className="text-xs text-gray-600 dark:text-zinc-500 -mt-0.5">Character development & visual direction</p>
                            </div>
                        </div>

                        {/* Right: Approval or Progress */}
                        {props.isAwaitingVPApproval ? (
                            <Button 
                                onClick={props.onApproveVP} 
                                disabled={props.establishingShot?.isRegenerating || props.stylePalette?.isRegenerating || props.keyObject?.isRegenerating}
                            >
                                <span className="flex items-center space-x-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Approve & Generate Script</span>
                                </span>
                            </Button>
                        ) : (
                            <div className="flex items-center space-x-2">
                                <div className="flex items-center space-x-1.5">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                </div>
                                <span className="text-xs text-gray-600 dark:text-zinc-500 ml-2">Step 3 of 3</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className={`transition-opacity duration-300 ${props.isLoading ? 'opacity-50' : 'opacity-100'}`}>

                {/* Modern Two-Column Layout */}
                <div className="max-w-[1800px] mx-auto px-6 lg:px-8 py-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Left Column - Main Content (Characters) */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Characters Section */}
                            <div className="space-y-5">
                                {/* Section Header */}
                                <div className="mb-6">
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Characters</h2>
                                    <p className="text-sm text-gray-600 dark:text-zinc-400">{props.characters.length} character{props.characters.length !== 1 ? 's' : ''}</p>
                                </div>
                        {props.characters.map(char => (
                            <CharacterCard
                                key={char.name}
                                character={char}
                                onReplaceFace={props.onReplaceFace}
                                onUpdate={props.onUpdate}
                                onRegenerateDetails={props.onRegenerateDetails}
                                onGenerateSheet={props.onGenerateSheet}
                                onSyncDetails={props.onSyncDetails}
                            />
                        ))}
                                {props.characters.length === 0 && (
                                    <div className="relative text-center py-24 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950/20 dark:via-purple-950/20 dark:to-pink-950/20 rounded-3xl border-2 border-dashed border-indigo-200 dark:border-indigo-900/50 overflow-hidden">
                                        {/* Background Pattern */}
                                        <div className="absolute inset-0 opacity-5">
                                            <div className="absolute inset-0" style={{backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '32px 32px'}}></div>
                                        </div>
                                        
                                        {/* Content */}
                                        <div className="relative">
                                            {/* Animated Icon */}
                                            <div className="relative inline-block mb-6">
                                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full blur-2xl opacity-30 animate-pulse"></div>
                                                <div className="relative w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-3xl flex items-center justify-center shadow-2xl transform hover:scale-110 transition-transform duration-300">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                                    </svg>
                                                </div>
                                            </div>
                                            
                                            {/* Text */}
                                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">No Characters Yet</h3>
                                            <p className="text-base text-gray-600 dark:text-zinc-400 mb-2">Your cast will appear here after generation</p>
                                            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 dark:text-zinc-500">
                                                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                                                <span>Waiting for AI to create characters...</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Column - Sidebar */}
                        <div className="space-y-6">
                            
                            {/* Visual Direction */}
                            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-lg overflow-hidden">
                                <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4">
                                    <div className="flex items-center space-x-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <h3 className="text-base font-bold text-white">Visual Assets</h3>
                                    </div>
                                </div>
                                <div className="p-4 space-y-3">
                        <VisualAssetCard 
                            asset={props.establishingShot} 
                            title="🏞️ Establishing Shot" 
                            onRegenerate={props.onRegenerateEstablishingShot} 
                            isAwaitingApproval={props.isAwaitingVPApproval} 
                        />
                        <VisualAssetCard 
                            asset={props.stylePalette} 
                            title="🎨 Style Palette" 
                            onRegenerate={props.onRegenerateStylePalette} 
                            isAwaitingApproval={props.isAwaitingVPApproval} 
                        />
                                    <VisualAssetCard 
                                        asset={props.keyObject} 
                                        title="🔑 Key Object" 
                                        onRegenerate={props.onRegenerateKeyObject} 
                                        isAwaitingApproval={props.isAwaitingVPApproval} 
                                    />
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default RefinementView;
