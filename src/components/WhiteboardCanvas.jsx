import { useEffect, useRef, useState, useCallback } from 'react';
import useSocketStore from '../store/useSocketStore';

// Assign consistent color per userId
const USER_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4'];
const getUserColor = (id) => USER_COLORS[(id?.charCodeAt(0) || 0) % USER_COLORS.length];

const WhiteboardCanvas = ({ roomId, user, tool, color, size, onClear }) => {
    const canvasRef = useRef(null);       // Main drawing canvas
    const overlayRef = useRef(null);      // Overlay for shape preview
    const contextRef = useRef(null);
    const overlayCtxRef = useRef(null);

    const [isDrawing, setIsDrawing] = useState(false);
    const shapeStart = useRef({ x: 0, y: 0 });
    const lastPos = useRef({ x: 0, y: 0 });
    const snapshotRef = useRef(null);     // snapshot before shape draw

    // Undo / Redo
    const historyRef = useRef([]);
    const redoHistoryRef = useRef([]);

    // Live Cursors: { userId: { x, y, name, color } }
    const [cursors, setCursors] = useState({});

    const socket = useSocketStore((state) => state.socket);

    // ─── Canvas Setup ─────────────────────────────────────────────────────────
    useEffect(() => {
        const canvas = canvasRef.current;
        const overlay = overlayRef.current;

        const setCanvasSize = () => {
            const parent = canvas.parentElement;
            const w = parent.clientWidth;
            const h = parent.clientHeight;

            // Capture content before resize
            const oldData = canvas.toDataURL();

            // Main canvas
            canvas.width = w * 2;
            canvas.height = h * 2;
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;

            const ctx = canvas.getContext('2d');
            ctx.scale(2, 2);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            contextRef.current = ctx;

            // Overlay canvas (same size)
            overlay.width = w * 2;
            overlay.height = h * 2;
            overlay.style.width = `${w}px`;
            overlay.style.height = `${h}px`;
            const octx = overlay.getContext('2d');
            octx.scale(2, 2);
            octx.lineCap = 'round';
            octx.lineJoin = 'round';
            overlayCtxRef.current = octx;

            // Restore content after resize
            const img = new Image();
            img.src = oldData;
            img.onload = () => {
                ctx.drawImage(img, 0, 0, w, h);
            };

            if (historyRef.current.length === 0) {
                saveState();
            }
        };

        setCanvasSize();
        window.addEventListener('resize', setCanvasSize);
        return () => window.removeEventListener('resize', setCanvasSize);
    }, []);

    // ─── Socket Listeners ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const onDraw = (data) => {
            drawSegment(data.x0, data.y0, data.x1, data.y1, data.color, data.size, data.tool);
        };

        const onDrawShape = (data) => {
            commitShape(data.tool, data.x0, data.y0, data.x1, data.y1, data.color, data.size);
        };

        const onClearCanvas = () => {
            clearCanvasOnly();
            historyRef.current = [];
            redoHistoryRef.current = [];
            saveState();
        };

        const onSyncCanvas = (dataUrl) => {
            restoreFromDataUrl(dataUrl);
        };

        const onLoadCanvas = (canvasData) => {
            if (canvasData && canvasData.length > 0) {
                restoreFromDataUrl(canvasData[canvasData.length - 1]);
            }
        };

        const onCursorMoved = ({ userId, name, x, y, color: cursorColor }) => {
            setCursors(prev => ({ ...prev, [userId]: { x, y, name, color: cursorColor } }));
        };

        const onCursorLeft = ({ userId }) => {
            setCursors(prev => { const n = { ...prev }; delete n[userId]; return n; });
        };

        socket.on('draw', onDraw);
        socket.on('draw_shape', onDrawShape);
        socket.on('clear_canvas', onClearCanvas);
        socket.on('sync_canvas', onSyncCanvas);
        socket.on('load_canvas', onLoadCanvas);
        socket.on('cursor_moved', onCursorMoved);
        socket.on('cursor_left', onCursorLeft);

        return () => {
            socket.off('draw', onDraw);
            socket.off('draw_shape', onDrawShape);
            socket.off('clear_canvas', onClearCanvas);
            socket.off('sync_canvas', onSyncCanvas);
            socket.off('load_canvas', onLoadCanvas);
            socket.off('cursor_moved', onCursorMoved);
            socket.off('cursor_left', onCursorLeft);
        };
    }, [socket]);

    // ─── Tool / Color / Size sync ─────────────────────────────────────────────
    useEffect(() => {
        const ctx = contextRef.current;
        if (!ctx) return;
        if (tool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineWidth = size * 2;
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = color;
            ctx.lineWidth = size;
        }
    }, [tool, color, size]);

    // ─── Clear trigger from parent ─────────────────────────────────────────────
    useEffect(() => {
        if (onClear) {
            handleClearCanvas();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onClear]);

    // ─── Expose Undo/Redo/Save to parent via window ────────────────────────────
    useEffect(() => {
        window.performUndo = handleUndo;
        window.performRedo = handleRedo;
        window.performSave = handleSaveSnapshot;
        return () => {
            delete window.performUndo;
            delete window.performRedo;
            delete window.performSave;
        };
    });

    // ─── Drawing Helpers ──────────────────────────────────────────────────────

    const drawSegment = (x0, y0, x1, y1, strokeColor, strokeSize, activeTool) => {
        const ctx = contextRef.current;
        if (!ctx) return;
        const prevGCO = ctx.globalCompositeOperation;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (activeTool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineWidth = strokeSize * 2;
            ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = strokeSize;
        }
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.restore();
        ctx.globalCompositeOperation = prevGCO;
    };

    const commitShape = (shapeTool, x0, y0, x1, y1, strokeColor, strokeSize) => {
        const ctx = contextRef.current;
        if (!ctx) return;
        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeSize;
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath();
        if (shapeTool === 'line') {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
        } else if (shapeTool === 'rect') {
            ctx.rect(x0, y0, x1 - x0, y1 - y0);
        } else if (shapeTool === 'circle') {
            const rx = Math.abs(x1 - x0) / 2;
            const ry = Math.abs(y1 - y0) / 2;
            const cx = x0 + (x1 - x0) / 2;
            const cy = y0 + (y1 - y0) / 2;
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.restore();
    };

    const drawShapePreview = (x0, y0, x1, y1) => {
        const octx = overlayCtxRef.current;
        const overlay = overlayRef.current;
        if (!octx) return;
        octx.clearRect(0, 0, overlay.width, overlay.height);
        octx.save();
        octx.strokeStyle = color;
        octx.lineWidth = size;
        octx.globalCompositeOperation = 'source-over';
        octx.beginPath();
        if (tool === 'line') {
            octx.moveTo(x0, y0);
            octx.lineTo(x1, y1);
        } else if (tool === 'rect') {
            octx.rect(x0, y0, x1 - x0, y1 - y0);
        } else if (tool === 'circle') {
            const rx = Math.abs(x1 - x0) / 2;
            const ry = Math.abs(y1 - y0) / 2;
            const cx = x0 + (x1 - x0) / 2;
            const cy = y0 + (y1 - y0) / 2;
            octx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        }
        octx.stroke();
        octx.restore();
    };

    const clearOverlay = () => {
        const overlay = overlayRef.current;
        const octx = overlayCtxRef.current;
        if (octx && overlay) octx.clearRect(0, 0, overlay.width, overlay.height);
    };

    // ─── Mouse Events ─────────────────────────────────────────────────────────

    const isShapeTool = () => ['line', 'rect', 'circle'].includes(tool);

    const startDrawing = ({ nativeEvent }) => {
        const { offsetX, offsetY } = nativeEvent;
        setIsDrawing(true);
        lastPos.current = { x: offsetX, y: offsetY };
        shapeStart.current = { x: offsetX, y: offsetY };

        if (isShapeTool()) {
            // Save snapshot so we can restore while previewing
            snapshotRef.current = canvasRef.current.toDataURL();
        }
    };

    const finishDrawing = ({ nativeEvent }) => {
        if (!isDrawing) return;
        setIsDrawing(false);

        if (isShapeTool()) {
            const { offsetX, offsetY } = nativeEvent;
            const { x: x0, y: y0 } = shapeStart.current;

            clearOverlay();
            commitShape(tool, x0, y0, offsetX, offsetY, color, size);
            saveState();

            if (socket) {
                socket.emit('draw_shape', {
                    roomId, tool,
                    x0, y0, x1: offsetX, y1: offsetY,
                    color, size,
                });
                socket.emit('save_canvas', { roomId, canvasData: [canvasRef.current.toDataURL()] });
            }
        } else {
            saveState();
            if (socket) {
                socket.emit('save_canvas', { roomId, canvasData: [canvasRef.current.toDataURL()] });
            }
        }
    };

    const draw = ({ nativeEvent }) => {
        if (!isDrawing) return;
        const { offsetX, offsetY } = nativeEvent;

        if (isShapeTool()) {
            drawShapePreview(shapeStart.current.x, shapeStart.current.y, offsetX, offsetY);
        } else {
            const x0 = lastPos.current.x;
            const y0 = lastPos.current.y;

            drawSegment(x0, y0, offsetX, offsetY, tool === 'eraser' ? null : color, size, tool);

            if (socket) {
                socket.emit('draw', {
                    roomId, x0, y0, x1: offsetX, y1: offsetY,
                    color, size, tool,
                });
            }
            lastPos.current = { x: offsetX, y: offsetY };
        }
    };

    const onMouseMove = ({ nativeEvent }) => {
        draw({ nativeEvent });
        // Emit cursor position
        if (socket && user) {
            socket.emit('cursor_move', {
                roomId,
                userId: user._id,
                name: user.name,
                color: getUserColor(user._id),
                x: nativeEvent.offsetX,
                y: nativeEvent.offsetY,
            });
        }
    };

    // ─── Actions ──────────────────────────────────────────────────────────────

    const clearCanvasOnly = () => {
        const canvas = canvasRef.current;
        const ctx = contextRef.current;
        if (ctx && canvas) {
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
        }
    };

    const handleClearCanvas = () => {
        clearCanvasOnly();
        historyRef.current = [];
        redoHistoryRef.current = [];
        saveState();
        if (socket) socket.emit('clear_canvas', { roomId });
    };

    const saveState = () => {
        if (!canvasRef.current) return;
        const dataUrl = canvasRef.current.toDataURL();
        historyRef.current = [...historyRef.current, dataUrl];
        redoHistoryRef.current = [];
    };

    const restoreFromDataUrl = (dataUrl) => {
        const ctx = contextRef.current;
        const canvas = canvasRef.current;
        if (!ctx || !canvas) return;
        const img = new Image();
        img.src = dataUrl;
        img.onload = () => {
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.clientWidth, canvas.clientHeight);
            ctx.restore();
        };
    };

    const handleUndo = useCallback(() => {
        const hist = historyRef.current;
        if (hist.length > 1) {
            const newHistory = [...hist];
            const popped = newHistory.pop();
            redoHistoryRef.current = [...redoHistoryRef.current, popped];
            historyRef.current = newHistory;
            const prev = newHistory[newHistory.length - 1];
            restoreFromDataUrl(prev);
            if (socket) socket.emit('sync_canvas', { roomId, canvasData: prev });
        }
    }, [socket, roomId]);

    const handleRedo = useCallback(() => {
        const redo = redoHistoryRef.current;
        if (redo.length > 0) {
            const newRedo = [...redo];
            const state = newRedo.pop();
            redoHistoryRef.current = newRedo;
            historyRef.current = [...historyRef.current, state];
            restoreFromDataUrl(state);
            if (socket) socket.emit('sync_canvas', { roomId, canvasData: state });
        }
    }, [socket, roomId]);

    const handleSaveSnapshot = () => {
        const dataUrl = canvasRef.current.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'img.png';
        link.href = dataUrl;
        link.click();
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const ctx = contextRef.current;
                    if (!ctx) return;
                    // Draw image at moderate size (400px width, retain aspect)
                    const drawWidth = Math.min(400, img.width);
                    const drawHeight = (img.height / img.width) * drawWidth;
                    ctx.drawImage(img, 50, 50, drawWidth, drawHeight);
                    saveState();
                    if (socket) {
                        const dataUrl = canvasRef.current.toDataURL();
                        socket.emit('sync_canvas', { roomId, canvasData: dataUrl });
                        socket.emit('save_canvas', { roomId, canvasData: [dataUrl] });
                    }
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
        >
            {/* Main canvas */}
            <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseUp={finishDrawing}
                onMouseOut={finishDrawing}
                onMouseMove={onMouseMove}
                style={{
                    position: 'absolute', top: 0, left: 0,
                    width: '100%', height: '100%',
                    touchAction: 'none',
                    cursor: tool === 'eraser' ? 'cell' : 'crosshair',
                    zIndex: 1,
                }}
            />

            {/* Overlay canvas (shape preview) */}
            <canvas
                ref={overlayRef}
                style={{
                    position: 'absolute', top: 0, left: 0,
                    width: '100%', height: '100%',
                    pointerEvents: 'none',
                    zIndex: 2,
                }}
            />

            {/* Live Cursors */}
            {Object.entries(cursors).map(([uid, cur]) => (
                <div
                    key={uid}
                    style={{
                        position: 'absolute',
                        left: cur.x,
                        top: cur.y,
                        pointerEvents: 'none',
                        zIndex: 10,
                        transform: 'translate(8px, 8px)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                    }}
                >
                    {/* Cursor dot */}
                    <div style={{
                        width: 10, height: 10,
                        background: cur.color,
                        borderRadius: '50%',
                        border: '2px solid white',
                        boxShadow: `0 0 6px ${cur.color}`,
                    }} />
                    {/* Name tag */}
                    <span style={{
                        background: cur.color,
                        color: 'white',
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: '10px',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                    }}>
                        {cur.name}
                    </span>
                </div>
            ))}
        </div>
    );
};

export default WhiteboardCanvas;
