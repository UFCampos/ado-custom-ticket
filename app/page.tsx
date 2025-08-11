"use client"

import type React from "react"

import { useState, useRef, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Download, Shield, Lock, Eye, Upload, CheckCircle, Maximize2, X, Printer, Info } from "lucide-react"

interface TicketData {
  zona: string
  sector: string
  fila: string
  asiento: string
  numeroOrden: string
  qrImage: string | null
}

export default function AdoTicketGenerator() {
  const [ticketData, setTicketData] = useState<TicketData>({
    zona: "",
    sector: "",
    fila: "",
    asiento: "",
    numeroOrden: "",
    qrImage: null,
  })

  const [isGenerating, setIsGenerating] = useState(false)
  const [showSecurityInfo, setShowSecurityInfo] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [generatedCanvas, setGeneratedCanvas] = useState<HTMLCanvasElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleInputChange = (field: keyof TicketData, value: string) => {
    // Convert all text input to uppercase
    const upperValue = value.toUpperCase()
    setTicketData((prev) => ({ ...prev, [field]: upperValue }))
  }

  const handleQRUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      alert("Por favor, selecciona un archivo de imagen válido para el QR.")
      return
    }

    const reader = new FileReader()

    reader.onload = (event) => {
      const result = event.target?.result
      if (result && typeof result === "string") {
        setTicketData((prev) => ({ ...prev, qrImage: result }))
      } else {
        alert("Error al procesar la imagen del QR.")
      }
    }

    reader.onerror = () => {
      alert("Error al cargar la imagen del QR. Por favor, intenta con otra imagen.")
    }

    reader.readAsDataURL(file)
  }, [])

  const removeQR = useCallback(() => {
    setTicketData((prev) => ({ ...prev, qrImage: null }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  // Helper function to wrap text within a given width
  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(" ")
    const lines: string[] = []
    let currentLine = words[0]

    for (let i = 1; i < words.length; i++) {
      const word = words[i]
      const width = ctx.measureText(currentLine + " " + word).width
      if (width < maxWidth) {
        currentLine += " " + word
      } else {
        lines.push(currentLine)
        currentLine = word
      }
    }
    lines.push(currentLine)
    return lines
  }

  // Helper function to draw text with proper wrapping and positioning
  const drawWrappedText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight = 18,
  ) => {
    if (!text) return y

    const lines = wrapText(ctx, text, maxWidth)
    let currentY = y

    lines.forEach((line, index) => {
      // Add stroke for better visibility
      ctx.strokeText(line, x, currentY)
      ctx.fillText(line, x, currentY)
      currentY += lineHeight
    })

    return currentY
  }

  const generateTicketCanvas = useCallback(async () => {
    if (!canvasRef.current) return null

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")

    if (!ctx) {
      console.error("Could not get canvas context")
      return null
    }

    // Use original template dimensions: 1200x400 pixels
    const canvasWidth = 1200
    const canvasHeight = 400

    // Set canvas size to match template
    canvas.width = canvasWidth
    canvas.height = canvasHeight

    try {
      // Load template image
      const templateImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.onload = () => resolve(img)
        img.onerror = (error) => reject(new Error("Failed to load template image"))
        img.src = "/template.jpg"
      })

      // Draw template
      ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height)

      // Set font styles for ticket data
      ctx.fillStyle = "#FFFFFF"
      ctx.strokeStyle = "#000000"
      ctx.lineWidth = 2
      ctx.font = "bold 16px Arial"
      ctx.textAlign = "center"

      // Define field positions and widths for proper spacing (original coordinates)
      const fieldWidth = 70 // Maximum width for each field
      const lineHeight = 16
      const startY = 60

      // Field positions (original coordinates)
      const zonaX = 935
      const sectorX = 1010
      const filaX = 1070
      const asientoX = 1140

      // Draw each field with wrapping
      const currentY = startY

      // Draw ZONA field
      if (ticketData.zona) {
        drawWrappedText(ctx, ticketData.zona, zonaX, currentY, fieldWidth, lineHeight)
      }

      // Draw SECTOR field
      if (ticketData.sector) {
        drawWrappedText(ctx, ticketData.sector, sectorX, currentY, fieldWidth, lineHeight)
      }

      // Draw FILA field
      if (ticketData.fila) {
        drawWrappedText(ctx, ticketData.fila, filaX, currentY, fieldWidth, lineHeight)
      }

      // Draw ASIENTO field
      if (ticketData.asiento) {
        drawWrappedText(ctx, ticketData.asiento, asientoX, currentY, fieldWidth, lineHeight)
      }

      // Draw order number with wrapping (positioned lower)
      if (ticketData.numeroOrden) {
        ctx.font = "bold 16px Arial"
        const orderY = startY + 34
        const orderX = 1100 // Centered in the right section
        const orderWidth = 150 // Wider area for order number

        drawWrappedText(ctx, ticketData.numeroOrden, orderX, orderY, orderWidth, lineHeight)
      }

      // Draw QR code if provided (now optional)
      if (ticketData.qrImage) {
        try {
          const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image()
            img.crossOrigin = "anonymous"
            img.onload = () => resolve(img)
            img.onerror = (error) => reject(new Error("Failed to load QR image"))
            img.src = ticketData.qrImage!
          })

          // Fixed QR size and position (original coordinates)
          const qrSize = 236
          const qrX = 922
          const qrY = startY + 78

          // Clear the original QR area with white background
          ctx.fillStyle = "#FFFFFF"
          ctx.fillRect(qrX, qrY, qrSize, qrSize)

          // Draw the QR code at fixed size, ignoring original image dimensions
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize)
        } catch (qrError) {
          console.error("Error loading QR image:", qrError)
          // Continue without QR if it fails to load
        }
      }

      return canvas
    } catch (error) {
      console.error("Error generating ticket:", error)
      throw error
    }
  }, [ticketData])

  const generateTicket = useCallback(async () => {
    setIsGenerating(true)

    try {
      const canvas = await generateTicketCanvas()
      if (canvas) {
        setGeneratedCanvas(canvas)
      }
    } catch (error) {
      console.error("Error generating ticket:", error)
      alert("Error al generar el ticket. Por favor, verifica que la imagen del template esté disponible.")
    } finally {
      setIsGenerating(false)
    }
  }, [generateTicketCanvas])

  const openFullscreen = useCallback(() => {
    setIsFullscreen(true)
  }, [])

  const closeFullscreen = useCallback(() => {
    setIsFullscreen(false)
  }, [])

  const downloadTicket = useCallback(() => {
    if (!generatedCanvas) {
      alert("Por favor, genera el ticket primero.")
      return
    }

    const link = document.createElement("a")
    link.download = `ticket-ado-${ticketData.numeroOrden || "custom"}.png`
    link.href = generatedCanvas.toDataURL("image/png", 1.0) // Maximum quality for print
    link.click()
  }, [generatedCanvas, ticketData.numeroOrden])

  // Updated validation - QR is now optional
  const isFormValid =
    ticketData.zona && ticketData.sector && ticketData.fila && ticketData.asiento && ticketData.numeroOrden

  // Live Preview Component
  const LivePreview = () => (
    <div
      className="relative w-full bg-cover bg-center bg-no-repeat border border-slate-600 rounded"
      style={{
        backgroundImage: "url('/template.jpg')",
        aspectRatio: "3/1",
        minHeight: "200px",
      }}
    >
      {/* Text overlays positioned to match canvas coordinates */}
      <div className="absolute inset-0">
        {/* ZONA field */}
        {ticketData.zona && (
          <div
            className="absolute text-white font-bold text-center text-xs leading-tight"
            style={{
              left: "77.9%", // 935/1200
              top: "15%", // 60/400
              width: "5.8%", // 70/1200
              textShadow: "1px 1px 2px black",
            }}
          >
            {ticketData.zona}
          </div>
        )}

        {/* SECTOR field */}
        {ticketData.sector && (
          <div
            className="absolute text-white font-bold text-center text-xs leading-tight"
            style={{
              left: "84.2%", // 1010/1200
              top: "15%", // 60/400
              width: "5.8%", // 70/1200
              textShadow: "1px 1px 2px black",
            }}
          >
            {ticketData.sector}
          </div>
        )}

        {/* FILA field */}
        {ticketData.fila && (
          <div
            className="absolute text-white font-bold text-center text-xs leading-tight"
            style={{
              left: "89.2%", // 1070/1200
              top: "15%", // 60/400
              width: "5.8%", // 70/1200
              textShadow: "1px 1px 2px black",
            }}
          >
            {ticketData.fila}
          </div>
        )}

        {/* ASIENTO field */}
        {ticketData.asiento && (
          <div
            className="absolute text-white font-bold text-center text-xs leading-tight"
            style={{
              left: "95%", // 1140/1200
              top: "15%", // 60/400
              width: "5.8%", // 70/1200
              textShadow: "1px 1px 2px black",
            }}
          >
            {ticketData.asiento}
          </div>
        )}

        {/* Order Number */}
        {ticketData.numeroOrden && (
          <div
            className="absolute text-white font-bold text-center text-xs leading-tight"
            style={{
              left: "79.2%", // 950/1200 (centered around 1100)
              top: "23.5%", // 94/400 (60+34)
              width: "12.5%", // 150/1200
              textShadow: "1px 1px 2px black",
            }}
          >
            {ticketData.numeroOrden}
          </div>
        )}

        {/* QR Code */}
        {ticketData.qrImage && (
          <div
            className="absolute"
            style={{
              left: "76.8%", // 922/1200
              top: "34.5%", // 138/400 (60+78)
              width: "19.7%", // 236/1200
              height: "59%", // 236/400
            }}
          >
            <img
              src={ticketData.qrImage || "/placeholder.svg"}
              alt="QR Code"
              className="w-full h-full object-cover bg-white"
            />
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center space-y-4 py-8">
            <h1 className="text-4xl md:text-6xl font-bold text-white">Generador de Tickets</h1>
            <p className="text-xl text-purple-200">Ado World Tour 2025 - Ticket Personalizado</p>
            <div className="flex justify-center gap-2 flex-wrap">
              <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/30">
                <Shield className="w-4 h-4 mr-1" />
                100% Seguro
              </Badge>
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                <Lock className="w-4 h-4 mr-1" />
                Procesamiento Local
              </Badge>
              <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                <Eye className="w-4 h-4 mr-1" />
                Sin Almacenamiento
              </Badge>
            </div>
          </div>

          {/* Security Alert */}
          <Alert className="bg-green-500/10 border-green-500/30 text-green-300">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Máxima Seguridad Garantizada:</strong> Todos tus datos se procesan únicamente en tu dispositivo.
              No se envía información a ningún servidor externo.
              <Button
                variant="link"
                className="text-green-400 p-0 ml-2 h-auto"
                onClick={() => setShowSecurityInfo(!showSecurityInfo)}
              >
                Ver detalles técnicos
              </Button>
            </AlertDescription>
          </Alert>

          {showSecurityInfo && (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-green-400 flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Información de Seguridad
                </CardTitle>
              </CardHeader>
              <CardContent className="text-slate-300 space-y-3">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-white mb-2">🔒 Procesamiento Local</h4>
                    <p className="text-sm">Toda la generación del ticket ocurre en tu navegador usando HTML5 Canvas.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-2">🚫 Sin Servidores</h4>
                    <p className="text-sm">Tus datos nunca salen de tu dispositivo ni se almacenan en línea.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-2">🔐 Sin Cookies</h4>
                    <p className="text-sm">No utilizamos cookies de seguimiento ni almacenamos información personal.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-2">✅ Código Abierto</h4>
                    <p className="text-sm">Puedes inspeccionar el código fuente para verificar la seguridad.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Form Section */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Datos del Ticket</CardTitle>
                <CardDescription className="text-slate-400">Completa la información de tu asiento</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="zona" className="text-white">
                      Zona
                    </Label>
                    <Input
                      id="zona"
                      value={ticketData.zona}
                      onChange={(e) => handleInputChange("zona", e.target.value)}
                      placeholder="EJ: VIP"
                      className="bg-slate-700 border-slate-600 text-white uppercase"
                      style={{ textTransform: "uppercase" }}
                      maxLength={20}
                    />
                  </div>
                  <div>
                    <Label htmlFor="sector" className="text-white">
                      Sector
                    </Label>
                    <Input
                      id="sector"
                      value={ticketData.sector}
                      onChange={(e) => handleInputChange("sector", e.target.value)}
                      placeholder="EJ: A"
                      className="bg-slate-700 border-slate-600 text-white uppercase"
                      style={{ textTransform: "uppercase" }}
                      maxLength={15}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="fila" className="text-white">
                      Fila
                    </Label>
                    <Input
                      id="fila"
                      value={ticketData.fila}
                      onChange={(e) => handleInputChange("fila", e.target.value)}
                      placeholder="EJ: 5"
                      className="bg-slate-700 border-slate-600 text-white uppercase"
                      style={{ textTransform: "uppercase" }}
                      maxLength={10}
                    />
                  </div>
                  <div>
                    <Label htmlFor="asiento" className="text-white">
                      Asiento
                    </Label>
                    <Input
                      id="asiento"
                      value={ticketData.asiento}
                      onChange={(e) => handleInputChange("asiento", e.target.value)}
                      placeholder="EJ: 12"
                      className="bg-slate-700 border-slate-600 text-white uppercase"
                      style={{ textTransform: "uppercase" }}
                      maxLength={10}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="numeroOrden" className="text-white">
                    Número de Orden
                  </Label>
                  <Input
                    id="numeroOrden"
                    value={ticketData.numeroOrden}
                    onChange={(e) => handleInputChange("numeroOrden", e.target.value)}
                    placeholder="EJ: ADO2025001234"
                    className="bg-slate-700 border-slate-600 text-white uppercase"
                    style={{ textTransform: "uppercase" }}
                    maxLength={25}
                  />
                </div>

                <Separator className="bg-slate-600" />

                <div>
                  <Label htmlFor="qr" className="text-white">
                    Código QR <span className="text-slate-400 text-sm">(Opcional)</span>
                  </Label>
                  <div className="mt-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleQRUpload}
                      className="hidden"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        variant="outline"
                        className="flex-1 bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {ticketData.qrImage ? "Cambiar QR" : "Subir Código QR"}
                      </Button>
                      {ticketData.qrImage && (
                        <Button
                          onClick={removeQR}
                          variant="outline"
                          className="bg-red-700 border-red-600 text-white hover:bg-red-600"
                        >
                          Quitar
                        </Button>
                      )}
                    </div>
                    {ticketData.qrImage && (
                      <div className="mt-2 flex justify-center">
                        <img
                          src={ticketData.qrImage || "/placeholder.svg"}
                          alt="QR Preview"
                          className="w-20 h-20 object-contain border border-slate-600 rounded"
                        />
                      </div>
                    )}
                    <p className="text-xs text-slate-400 mt-1">
                      Si no subes un QR personalizado, se mantendrá el QR original del template
                    </p>
                  </div>
                </div>

                <Separator className="bg-slate-600" />

                {/* Print Information */}
                <Alert className="bg-blue-500/10 border-blue-500/30 text-blue-300">
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Printer className="w-4 h-4" />
                        <strong>Recomendación de Impresión</strong>
                      </div>
                      <div className="text-sm space-y-1">
                        <p>
                          <strong>150 DPI:</strong> 8.00" × 2.67" (20.3 × 6.8 cm) - Tamaño ideal para tickets
                        </p>
                        <p>
                          <strong>300 DPI:</strong> 4.00" × 1.33" (10.2 × 3.4 cm) - Más pequeño, alta calidad
                        </p>
                        <p className="text-blue-200">
                          💡 Configura tu impresora a <strong>150 DPI</strong> para obtener el mejor tamaño de ticket
                        </p>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="bg-slate-700/30 rounded-lg p-3 mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    <span className="text-sm font-medium text-white">Especificaciones del Ticket</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs text-slate-300">
                    <div>
                      <span className="text-slate-400">Píxeles:</span> 1200 × 400px
                    </div>
                    <div>
                      <span className="text-slate-400">Aspecto:</span> 3:1
                    </div>
                    <div>
                      <span className="text-slate-400">Formato:</span> PNG
                    </div>
                    <div>
                      <span className="text-slate-400">Calidad:</span> Máxima
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={generateTicket}
                    disabled={!isFormValid || isGenerating}
                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                  >
                    {isGenerating ? "Generando..." : "Generar Ticket"}
                  </Button>
                  <Button
                    onClick={downloadTicket}
                    disabled={!generatedCanvas}
                    variant="outline"
                    className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Preview Section */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  Vista Previa en Vivo
                  <Button
                    onClick={openFullscreen}
                    variant="outline"
                    size="sm"
                    className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                  >
                    <Maximize2 className="w-4 h-4 mr-2" />
                    Pantalla Completa
                  </Button>
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Vista previa en tiempo real de tu ticket
                  <br />
                  <span className="text-xs text-slate-500">
                    Dimensiones: 1200 × 400 pixels | Recomendado: 8" × 2.67" a 150 DPI
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative bg-slate-900 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
                  <LivePreview />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="text-center text-slate-400 py-8">
            <p className="text-sm">Generador de tickets personalizado para Ado World Tour 2025</p>
            <p className="text-xs mt-2">Desarrollado con tecnología segura y privada</p>
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full h-full flex items-center justify-center">
            <Button
              onClick={closeFullscreen}
              variant="outline"
              size="sm"
              className="absolute top-4 right-4 z-10 bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
            >
              <X className="w-4 h-4 mr-2" />
              Cerrar
            </Button>
            <Button
              onClick={downloadTicket}
              variant="outline"
              size="sm"
              className="absolute top-4 left-4 z-10 bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
              disabled={!generatedCanvas}
            >
              <Download className="w-4 h-4 mr-2" />
              Descargar (1200×400)
            </Button>

            <div className="w-full max-w-6xl">
              <LivePreview />
            </div>
          </div>
        </div>
      )}

      {/* Hidden canvas for generation */}
      <canvas ref={canvasRef} className="hidden" />
    </>
  )
}
