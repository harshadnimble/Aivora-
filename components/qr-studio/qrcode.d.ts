declare module "qrcode" {
  interface QRCodeMatrix {
    size: number;
    get(row: number, column: number): number;
  }

  interface QRCodeResult {
    version: number;
    modules: QRCodeMatrix;
  }

  const QRCode: {
    create(value: string, options: { errorCorrectionLevel: string }): QRCodeResult;
  };

  export default QRCode;
}
