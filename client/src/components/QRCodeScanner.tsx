import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface QRCodeScannerProps {
  onScan: (code: string) => Promise<void>;
  isScanning: boolean;
}

export function QRCodeScanner({ onScan, isScanning }: QRCodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initCamera = async () => {
      try {
        setIsInitializing(true);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setHasPermission(true);
          setError(null);

          // Start scanning after video loads
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            startScanning();
          };
        }
      } catch (err) {
        setHasPermission(false);
        setError(
          "Unable to access camera. Please check permissions and try again."
        );
      } finally {
        setIsInitializing(false);
      }
    };

    initCamera();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  const startScanning = () => {
    const scanInterval = setInterval(() => {
      if (
        videoRef.current &&
        canvasRef.current &&
        videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA
      ) {
        const context = canvasRef.current.getContext("2d");
        if (context) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          context.drawImage(videoRef.current, 0, 0);

          // Simple QR code detection (in production, use a library like jsQR)
          // For now, this is a placeholder for the scanning logic
        }
      }
    }, 500);

    return () => clearInterval(scanInterval);
  };

  if (isInitializing) {
    return (
      <Card className="card-elevated p-8">
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-accent animate-spin mb-4" />
          <p className="text-muted-foreground">Initializing camera...</p>
        </div>
      </Card>
    );
  }

  if (hasPermission === false) {
    return (
      <Card className="card-elevated p-8">
        <div className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="w-8 h-8 text-destructive mb-4" />
          <p className="text-destructive font-medium mb-2">Camera Access Denied</p>
          <p className="text-muted-foreground text-center text-sm">
            {error}
          </p>
          <Button
            onClick={() => window.location.reload()}
            className="button-secondary mt-4"
          >
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="card-elevated overflow-hidden">
      <div className="relative bg-black">
        {/* Video Stream */}
        <video
          ref={videoRef}
          className="w-full h-auto aspect-video object-cover"
          playsInline
        />

        {/* Scanning Overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-64 h-64 border-4 border-accent rounded-lg opacity-75 animate-pulse"></div>
        </div>

        {/* Camera Icon */}
        <div className="absolute top-4 left-4 bg-black/50 rounded-full p-2">
          <Camera className="w-6 h-6 text-white" />
        </div>

        {/* Instructions */}
        <div className="absolute bottom-4 left-0 right-0 text-center">
          <p className="text-white text-sm font-medium">
            Point camera at QR code
          </p>
        </div>
      </div>

      {/* Canvas for QR detection (hidden) */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Info */}
      <div className="p-4 bg-blue-50 border-t border-border">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-foreground">Ready to scan</p>
            <p className="text-muted-foreground">
              Position the QR code within the frame to scan
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
