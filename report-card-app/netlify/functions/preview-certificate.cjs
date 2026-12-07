const { buildCertificatePdf } = require('./lib/certificate.cjs')

exports.handler = async (event) => {
  try {
    const code = (event.queryStringParameters && event.queryStringParameters.code) || 'GIFT-TEST-1234'
    const pdfBuffer = await buildCertificatePdf(code.toUpperCase())
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="gift-certificate-preview.pdf"'
      },
      body: pdfBuffer.toString('base64'),
      isBase64Encoded: true
    }
  } catch (err) {
    return { statusCode: 500, body: 'Preview error: ' + err.message }
  }
}
