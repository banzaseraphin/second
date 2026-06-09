import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import jsQR from "jsqr";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Camera, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ScanResult {
  qrCodeId: number;
  areaId: number;
  areaName: string;
  scannedAt: Date;
}

export default function GuardScanQR() {
  const [, setLocation] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCodes, setScannedCodes] = useState<ScanResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cameraPermission, setCameraPermission] = useState<"granted" | "denied" | "pending">("pending");
  const [scannedQRIds, setScannedQRIds] = useState<Set<number>>(new Set());

  const scanQRMutation = trpc.guard.scanQRCode.useMutation({
    onSuccess: (result) => {
      toast.success(`✓ QR Code Scanned (${result.scannedCount}/${result.totalRequired})`);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to scan QR code");
    },
  });

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraPermission("granted");
          setIsScanning(true);
          scanQRCodes();
        }
      } catch (err) {
        setCameraPermission("denied");
        setError("Camera access denied. Please enable camera permissions.");
      }
    };

    startCamera();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  const scanQRCodes = () => {
    const scanInterval = setInterval(() => {
      if (videoRef.current && canvasRef.current && isScanning) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        if (ctx && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);

          if (code) {
            try {
              const qrData = JSON.parse(code.data);
              if (qrData.qrCodeId && qrData.areaId && !scannedQRIds.has(qrData.qrCodeId)) {
                const newScan: ScanResult = {
                  qrCodeId: qrData.qrCodeId,
                  areaId: qrData.areaId,
                  areaName: qrData.areaName || `Area ${qrData.areaId}`,
                  scannedAt: new Date(),
                };
                setScannedCodes((prev) => [...prev, newScan]);
                setScannedQRIds((prev) => {
                  const newSet = new Set(prev);
                  newSet.add(qrData.qrCodeId);
                  return newSet;
                });
                scanQRMutation.mutate({ qrCodeId: qrData.qrCodeId, areaId: qrData.areaId });
              }
            } catch {
              // Invalid QR code format, ignore
            }
          }
        }
      }
    }, 500);

    return () => clearInterval(scanInterval);
  };

  const handleStopScanning = () => {
    setIsScanning(false);
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
    }
  };

  const handleBack = () => {
    handleStopScanning();
    setLocation("/guard/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50 shadow-sm">
        <div className="container py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Scan QR Codes</h1>
            <p className="text-sm text-muted-foreground">Point camera at QR codes to log patrol</p>
          </div>
          <Button onClick={handleBack} className="button-secondary" size="sm">
            <X className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Feed */}
          <div className="lg:col-span-2">
            <Card className="card-elevated overflow-hidden">
              {cameraPermission === "granted" ? (
                <div className="relative bg-black aspect-video">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Scanning Frame */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-64 h-64 border-4 border-green-500 rounded-lg shadow-lg">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-green-500/30 to-transparent animate-pulse"></div>
                    </div>
                  </div>

                  {/* Status Indicator */}
                  <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-white text-sm font-medium">Scanning...</span>
                  </div>
                </div>
              ) : (
                <div className="aspect-video bg-slate-100 flex flex-col items-center justify-center gap-4">
                  <AlertCircle className="w-12 h-12 text-red-600" />
                  <div className="text-center">
                    <p className="font-semibold text-foreground mb-2">Camera Access Denied</p>
                    <p className="text-sm text-muted-foreground">{error}</p>
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Scanned Codes List */}
          <div>
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Scanned Codes
              </h2>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {scannedCodes.length > 0 ? (
                  scannedCodes.map((scan, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg"
                    >
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">
                          {scan.areaName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          QR #{scan.qrCodeId}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {scan.scannedAt.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Camera className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                    <p className="text-sm text-muted-foreground">No codes scanned yet</p>
                  </div>
                )}
              </div>

              {scannedCodes.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-sm font-medium text-foreground mb-3">
                    Progress: {scannedCodes.length} scanned
                  </p>
                  <Button className="button-primary w-full" onClick={handleBack} size="sm">
                    Complete Scan
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
