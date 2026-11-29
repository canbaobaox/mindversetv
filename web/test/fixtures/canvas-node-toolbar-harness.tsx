import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { App, ConfigProvider } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CanvasNodeToolbar } from "@/components/canvas/canvas-node-toolbar";
import { getAntThemeConfig } from "@/lib/app-theme";
import { defaultModelCapabilityConfig } from "@/lib/model-capabilities";
import { createModelChannel, defaultConfig, useConfigStore } from "@/stores/use-config-store";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";

const channel = createModelChannel({ id: "fixture", name: "Fixture", baseUrl: "https://example.invalid", apiKey: "fixture", models: ["image-a"] });
channel.modelProfiles = channel.models.map((model) => {
    const capabilityConfig = defaultModelCapabilityConfig("openai-image");
    return { model, displayName: model, capability: "image" as const, protocol: "openai-image" as const, capabilityConfig };
});
const config = { ...defaultConfig, channels: [channel], imageModel: "fixture::image-a" };
useConfigStore.setState({ config, isAiConfigReady: true });

const node: CanvasNodeData = {
    id: "img-1",
    type: CanvasNodeType.Image,
    title: "图片",
    position: { x: 0, y: 0 },
    width: 320,
    height: 180,
    metadata: { content: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", prompt: "a cat" },
};

function Harness() {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [calls, setCalls] = useState<Array<{ kind: string; presetId: string }>>([]);
    const [closed, setClosed] = useState(0);
    // 工具条在真实应用里是选中节点后才挂载（容器 ref 早已就绪）；这里也分两阶段挂载，
    // 否则 React 19 下工具条的锚点量测 effect 会在容器 ref 挂上之前跑一次且永不重试。
    const [toolbarReady, setToolbarReady] = useState(false);
    useEffect(() => { setToolbarReady(true); }, []);
    const noop = () => {};
    return (
        <main style={{ padding: 24 }}>
            <div ref={containerRef} data-testid="canvas-container" style={{ position: "relative", width: 800, height: 600 }}>
                <div data-node-id="img-1" style={{ position: "absolute", left: 200, top: 200, width: 320, height: 180 }} />
                {toolbarReady ? (
                    <CanvasNodeToolbar
                        node={node}
                        viewport={{ x: 0, y: 0, k: 1 }}
                        containerRef={containerRef}
                        onKeep={noop}
                        onLeave={noop}
                        onInfo={noop}
                        onEditText={noop}
                        onDecreaseFont={noop}
                        onIncreaseFont={noop}
                        onToggleDialog={noop}
                        onAnnotate={noop}
                        onGenerateImage={noop}
                        onUpload={noop}
                        onDownload={noop}
                        onSaveAsset={noop}
                        onMaskEdit={noop}
                        onEmotion={noop}
                        onPortraitTexture={noop}
                        onCrop={noop}
                        onSplit={noop}
                        onUpscale={noop}
                        onAngle={noop}
                        onLighting={noop}
                        onPanorama={noop}
                        onPanoramaConfig={noop}
                        onImageTemplate={(_target, kind, presetId) => setCalls((current) => [...current, { kind, presetId }])}
                        onVideoTemplate={noop}
                        onMakeup={noop}
                        imageNodes={[node]}
                        onClose={() => setClosed((current) => current + 1)}
                        onViewImage={noop}
                        onExtractVideoFrames={noop}
                        onExtractAudioFromVideo={noop}
                        onTrimVideoSegments={noop}
                        onDepthCapture={noop}
                        onSubtitleErase={noop}
                        onSubtitles={noop}
                        onTimeline={noop}
                        extractingVideoFrames={false}
                        extractingAudio={false}
                        trimmingVideo={false}
                        onReversePrompt={noop}
                        onRetry={noop}
                        onToggleFreeResize={noop}
                        onToggleLocked={noop}
                        onDelete={noop}
                        workspaceMode="professional"
                    />
                ) : null}
            </div>
            <output data-testid="calls">{JSON.stringify(calls)}</output>
            <output data-testid="closed">{String(closed)}</output>
        </main>
    );
}

createRoot(document.getElementById("root")!).render(<ConfigProvider theme={getAntThemeConfig(false)}><App><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Harness /></QueryClientProvider></App></ConfigProvider>);
