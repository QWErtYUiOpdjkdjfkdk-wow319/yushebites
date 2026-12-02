import React, { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

// What gets stored inside a product's QR code. StockScanner reads the same "YB:<id>" format.
const productQRValue = (productId) => `YB:${productId}`;

// Draw the QR on a white square and return it as a PNG picture
const qrToPng = (svgEl, size = 800) =>
    new Promise((resolve, reject) => {
        const xml = new XMLSerializer().serializeToString(svgEl);
        const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0, size, size);
            URL.revokeObjectURL(url);
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("Could not make the picture"))),
                "image/png"
            );
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Could not draw the QR code"));
        };
        img.src = url;
    });

// Shows a product's QR code so it can be copied, downloaded or printed.
const ProductQR = ({ product, onClose }) => {
    const qrRef = useRef(null);
    const [status, setStatus] = useState("");

    const flash = (text) => {
        setStatus(text);
        setTimeout(() => setStatus(""), 3000);
    };

    const getSvg = () => qrRef.current?.querySelector("svg");

    const handleCopy = async () => {
        const svgEl = getSvg();
        if (!svgEl) return;
        if (!navigator.clipboard || !window.ClipboardItem) {
            flash("Copy isn't supported here. Use Download instead.");
            return;
        }
        try {
            // The picture is passed as a promise so browsers like Safari still allow the copy
            await navigator.clipboard.write([
                new ClipboardItem({ "image/png": qrToPng(svgEl) }),
            ]);
            flash("Copied! You can paste it anywhere.");
        } catch (error) {
            console.error("Copy failed:", error);
            flash("Could not copy. Use Download instead.");
        }
    };

    const handleDownload = async () => {
        const svgEl = getSvg();
        if (!svgEl) return;
        try {
            const blob = await qrToPng(svgEl);
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `${String(product.name).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr.png`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        } catch (error) {
            console.error("Download failed:", error);
            flash("Could not download the QR code.");
        }
    };

    const handlePrint = () => {
        const svg = qrRef.current?.innerHTML;
        if (!svg) return;
        const win = window.open("", "_blank", "width=420,height=520");
        if (!win) {
            alert("Allow pop-ups to print the QR code.");
            return;
        }
        const safeName = String(product.name).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
        win.document.write(
            `<html><head><title>${safeName} QR</title></head>` +
            `<body style="font-family:sans-serif;text-align:center;padding:24px">` +
            `${svg}<h2 style="margin:12px 0 0">${safeName}</h2></body></html>`
        );
        win.document.close();
        win.focus();
        win.print();
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-center p-4">
            <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-xs text-center relative">
                <button
                    className="absolute top-4 right-4 font-bold text-lg cursor-pointer"
                    onClick={onClose}
                >
                    X
                </button>
                <h1 className="text-xl font-bold mb-4">{product.emoji} {product.name}</h1>
                <div ref={qrRef} className="flex justify-center">
                    <QRCodeSVG value={productQRValue(product._id)} size={220} marginSize={2} />
                </div>
                <button
                    className="w-full mt-4 rounded-md bg-green-500 text-white p-2 cursor-pointer hover:bg-green-600"
                    onClick={handleCopy}
                >
                    Copy QR
                </button>
                <div className="flex gap-2 mt-2">
                    <button
                        className="flex-1 rounded-md bg-gray-700 text-white p-2 cursor-pointer hover:bg-gray-800"
                        onClick={handleDownload}
                    >
                        Download
                    </button>
                    <button
                        className="flex-1 rounded-md bg-blue-500 text-white p-2 cursor-pointer hover:bg-blue-600"
                        onClick={handlePrint}
                    >
                        Print
                    </button>
                </div>
                {status && <p className="mt-2 text-sm text-gray-700">{status}</p>}
            </div>
        </div>
    );
};

export default ProductQR;