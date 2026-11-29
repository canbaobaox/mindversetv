import { useEffect, useMemo, useState } from "react";
import { Button } from "antd";
import { buildGenerationConfig } from "@/lib/canvas/canvas-generation-config";
import { buildGridGenerateLabel } from "@/lib/canvas/canvas-grid-generate";
import { buildLensLabel } from "@/lib/canvas/canvas-lens";
import { buildViewpointLabel } from "@/lib/canvas/canvas-viewpoint";
import { canvasNodeCostTarget, formatInlineCostEstimate } from "@/lib/generation-cost-estimate";
import { useGenerationCostEstimateState } from "@/components/generation/generation-cost-badge";
import { AppModal } from "@/components/ui/product/app-modal";
import { modelDisplayName, useConfigStore } from "@/stores/use-config-store";
import type { CanvasNodeData } from "@/types/canvas";

// 图片模板生成确认：点选模板后先停一下，确认模板、模型与预计费用后再提交。
// 价格走生成面板同一条估价链路（后端 estimate 的 myxsai 扁平分支）；
// 估算不出时显示“价格待确认”，绝不编数字。取消只关确认框，模板面板保持打开。
export function ImageTemplateConfirmDialog({
    node,
    kind,
    presetId,
    onConfirm,
    onCancel,
}: {
    node: CanvasNodeData;
    kind: "viewpoint" | "lens" | "grid";
    presetId: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const config = useConfigStore((state) => state.config);
    const generationConfig = useMemo(() => buildGenerationConfig(config, node, "image"), [config, node]);
    const model = generationConfig.model;
    const label = kind === "viewpoint" ? buildViewpointLabel(presetId) : kind === "lens" ? buildLensLabel(presetId) : buildGridGenerateLabel(presetId);
    // 模板重绘固定出 1 张、当前图作唯一参考图，与提交时一致。
    const costTarget = useMemo(
        () => canvasNodeCostTarget({ mode: "image", config: { ...generationConfig, count: "1" }, referenceImages: 1, referenceVideos: 0 }),
        [generationConfig],
    );
    const { estimate } = useGenerationCostEstimateState(costTarget);
    const display = useMemo(() => formatInlineCostEstimate(estimate), [estimate]);
    // 估价请求失败时 estimate 一直为 null；3 秒后按“价格待确认”收敛，不一直停在“正在估算…”。
    const [settled, setSettled] = useState(false);
    useEffect(() => {
        if (estimate) setSettled(true);
    }, [estimate]);
    useEffect(() => {
        const timer = setTimeout(() => setSettled(true), 3000);
        return () => clearTimeout(timer);
    }, []);
    const priceText = !settled ? "正在估算…" : (display?.label ?? "价格待确认");
    return (
        <AppModal
            open
            centered
            title="确认生成图片"
            closable
            maskClosable
            keyboard
            onCancel={onCancel}
            footer={<><Button onClick={onCancel}>取消</Button><Button type="primary" onClick={onConfirm}>确认生成</Button></>}
        >
            <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">模板：</span>{label}</p>
                <p><span className="text-muted-foreground">模型：</span>{modelDisplayName(generationConfig, model)}</p>
                <p><span className="text-muted-foreground">预计费用：</span><span className="tabular-nums">{priceText}</span></p>
                {settled && display ? <p className="text-xs text-muted-foreground">{display.tooltip}</p> : null}
            </div>
        </AppModal>
    );
}
