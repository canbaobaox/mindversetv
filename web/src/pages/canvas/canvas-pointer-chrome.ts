import { canOpenCanvasNodePromptPanel, isCanvasMediaResultNode } from "@/lib/canvas/canvas-node-semantics";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";

export type CanvasNodeDragEndChrome = {
    dialogNodeId: string | null;
    toolbarNodeId?: string;
};

export function canvasNodeDragEndChrome(node: CanvasNodeData | undefined): CanvasNodeDragEndChrome {
    if (!node || !canOpenCanvasNodePromptPanel(node)) {
        return {
            dialogNodeId: null,
            toolbarNodeId: node && isCanvasMediaResultNode(node) ? node.id : undefined,
        };
    }
    // A drag selects a new node even though it is not a click. Keep the
    // generation editor bound to the node most recently moved.
    return { dialogNodeId: node.id };
}

export type CanvasMediaNodeClickChrome = {
    dialogNodeId: string | null;
    toolbarNodeId: string | null;
};

// 点选图片/视频节点时开哪一块：有内容的 result 节点直接开胶囊工具条，
// 不用再去找右边缘的“＋”；空的生成节点仍开提示词面板。
// 音频节点不在这里处理，沿用旧的 dock/面板逻辑。
export function canvasMediaNodeClickChrome(node: CanvasNodeData | undefined): CanvasMediaNodeClickChrome {
    if (!node || (node.type !== CanvasNodeType.Image && node.type !== CanvasNodeType.Video)) {
        return { dialogNodeId: null, toolbarNodeId: null };
    }
    if (isCanvasMediaResultNode(node)) {
        return { dialogNodeId: null, toolbarNodeId: node.id };
    }
    if (canOpenCanvasNodePromptPanel(node)) {
        return { dialogNodeId: node.id, toolbarNodeId: null };
    }
    return { dialogNodeId: null, toolbarNodeId: node.id };
}

export function canvasNodeInteractionStartChrome(input: { segmentRunningAudio: boolean; selectionModifier: boolean }) {
    if (input.segmentRunningAudio) return { ignore: true as const, closeToolbar: false, closeDialog: false };
    return { ignore: false as const, closeToolbar: true, closeDialog: input.selectionModifier };
}

export function resolvePromptDialogNode(candidate: CanvasNodeData | null | undefined): CanvasNodeData | null {
    if (!candidate) return null;
    return canOpenCanvasNodePromptPanel(candidate) ? candidate : null;
}

export function isCanvasPointerMoving(isNodeDragging: boolean, dragPreview: { nodeIds: ReadonlySet<string> } | null | undefined): boolean {
    return isNodeDragging || Boolean(dragPreview?.nodeIds.size);
}

export function shouldMountCanvasPromptPanel(nodeId: string, isNodeMoving: boolean, pickTargetId: string | null): boolean {
    // Keep the pick session alive while its prompt panel is hidden during a drag.
    return !isNodeMoving || nodeId === pickTargetId;
}
