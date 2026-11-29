import { expect, test } from "bun:test";

import { canvasMediaNodeClickChrome, canvasNodeDragEndChrome, canvasNodeInteractionStartChrome } from "@/pages/canvas/canvas-pointer-chrome";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";

function node(id: string, type: CanvasNodeData["type"], metadata: CanvasNodeData["metadata"] = {}): CanvasNodeData {
    return { id, type, title: id, position: { x: 0, y: 0 }, width: 720, height: 405, metadata };
}

test("clicking a media result opens the capsule toolbar, a generator opens the prompt panel", () => {
    expect(canvasMediaNodeClickChrome(undefined)).toEqual({ dialogNodeId: null, toolbarNodeId: null });
    expect(canvasMediaNodeClickChrome(node("gen", CanvasNodeType.Image))).toEqual({ dialogNodeId: "gen", toolbarNodeId: null });
    expect(canvasMediaNodeClickChrome(node("result", CanvasNodeType.Image, { content: "resource:1", nodeRole: "result" }))).toEqual({
        dialogNodeId: null,
        toolbarNodeId: "result",
    });
    // 已生成的视频同样走胶囊；空的视频生成节点仍开提示词面板。
    expect(canvasMediaNodeClickChrome(node("generated", CanvasNodeType.Video, { content: "resource:2", taskId: "task-1" }))).toEqual({
        dialogNodeId: null,
        toolbarNodeId: "generated",
    });
    expect(canvasMediaNodeClickChrome(node("video-gen", CanvasNodeType.Video))).toEqual({ dialogNodeId: "video-gen", toolbarNodeId: null });
    // 非媒体节点不在这里决定开哪一块。
    expect(canvasMediaNodeClickChrome(node("text", CanvasNodeType.Text))).toEqual({ dialogNodeId: null, toolbarNodeId: null });
});

test("drag end keeps the prompt panel on a generator and the media toolbar on a result", () => {
    expect(canvasNodeDragEndChrome(undefined)).toEqual({ dialogNodeId: null, toolbarNodeId: undefined });
    expect(canvasNodeDragEndChrome(node("gen", CanvasNodeType.Image))).toEqual({ dialogNodeId: "gen" });
    expect(canvasNodeDragEndChrome(node("result", CanvasNodeType.Image, { content: "resource:1", nodeRole: "result" }))).toEqual({
        dialogNodeId: null,
        toolbarNodeId: "result",
    });
});

test("audio extraction does not close toolbar chrome", () => {
    expect(canvasNodeInteractionStartChrome({ segmentRunningAudio: true, selectionModifier: true })).toEqual({
        ignore: true,
        closeToolbar: false,
        closeDialog: false,
    });
    expect(canvasNodeInteractionStartChrome({ segmentRunningAudio: false, selectionModifier: true })).toEqual({
        ignore: false,
        closeToolbar: true,
        closeDialog: true,
    });
});
