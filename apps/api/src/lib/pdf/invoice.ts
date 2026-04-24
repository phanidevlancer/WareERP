import type { TDocumentDefinitions, Content, TableCell } from 'pdfmake/interfaces'

export interface InvoicePdfData {
  invoice: {
    id: string
    invoiceNumber: string
    invoiceDate: Date | string
    gstinSeller: string
    gstinBuyer?: string | null
    sellerState: string
    buyerState?: string | null
    taxableAmount: string | number
    cgst: string | number
    sgst: string | number
    igst: string | number
    totalAmount: string | number
    irn?: string | null
    status: string
  }
  lineItems: Array<{
    description?: string | null
    hsnCode: string
    qty: string | number
    rate: string | number
    taxableValue: string | number
    gstRate: string | number
    cgst: string | number
    sgst: string | number
    igst: string | number
    total: string | number
  }>
  soNumber: string
  seller: {
    name: string
    gstin: string
    pan: string
    address: string
    state: string
  }
  buyer: {
    name: string
    gstin?: string | null
    address?: string | null
    state?: string | null
  }
}

const BRAND_BLUE = '#1e3a5f'
const LIGHT_GREY = '#f5f5f5'
const MID_GREY = '#888888'

function formatINR(amount: string | number): string {
  const n = Number(amount)
  if (isNaN(n)) return '₹0.00'
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDate(d: Date | string): string {
  const date = d instanceof Date ? d : new Date(d)
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function amountInWords(amount: string | number): string {
  const n = Math.round(Number(amount) * 100)
  if (isNaN(n) || n < 0) return 'Zero Rupees Only'
  const rupees = Math.floor(n / 100)
  const paise = n % 100

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function wordify(n: number): string {
    if (n === 0) return ''
    if (n < 20) return ones[n] + ' '
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '') + ' '
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred ' + wordify(n % 100)
    if (n < 100000) return wordify(Math.floor(n / 1000)) + 'Thousand ' + wordify(n % 1000)
    if (n < 10000000) return wordify(Math.floor(n / 100000)) + 'Lakh ' + wordify(n % 100000)
    return wordify(Math.floor(n / 10000000)) + 'Crore ' + wordify(n % 10000000)
  }

  const rupeesWords = wordify(rupees).trim() || 'Zero'
  const paisePart = paise > 0 ? ` and ${wordify(paise).trim()} Paise` : ''
  return `Rupees ${rupeesWords}${paisePart} Only`
}

export function buildInvoicePdf(data: InvoicePdfData): TDocumentDefinitions {
  const { invoice, lineItems, soNumber, seller, buyer } = data
  const isIntraState = invoice.sellerState === (invoice.buyerState || invoice.sellerState)
  const taxable = Number(invoice.taxableAmount)
  const cgst = Number(invoice.cgst)
  const sgst = Number(invoice.sgst)
  const igst = Number(invoice.igst)
  const total = Number(invoice.totalAmount)

  const lineItemHeaders: TableCell[] = [
    { text: '#', style: 'tableHeader', alignment: 'center' },
    { text: 'Description', style: 'tableHeader' },
    { text: 'HSN/SAC', style: 'tableHeader', alignment: 'center' },
    { text: 'Qty', style: 'tableHeader', alignment: 'right' },
    { text: 'Rate (₹)', style: 'tableHeader', alignment: 'right' },
    { text: 'Taxable (₹)', style: 'tableHeader', alignment: 'right' },
    ...(isIntraState
      ? [
          { text: 'CGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell,
          { text: 'SGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell,
        ]
      : [{ text: 'IGST (₹)', style: 'tableHeader', alignment: 'right' } as TableCell]),
    { text: 'Total (₹)', style: 'tableHeader', alignment: 'right' },
  ]

  const lineItemRows: TableCell[][] = lineItems.map((li, i) => [
    { text: String(i + 1), alignment: 'center' },
    { text: li.description || '—' },
    { text: li.hsnCode, alignment: 'center' },
    { text: Number(li.qty).toString(), alignment: 'right' },
    { text: formatINR(li.rate), alignment: 'right' },
    { text: formatINR(li.taxableValue), alignment: 'right' },
    ...(isIntraState
      ? [
          { text: formatINR(li.cgst), alignment: 'right' } as TableCell,
          { text: formatINR(li.sgst), alignment: 'right' } as TableCell,
        ]
      : [{ text: formatINR(li.igst), alignment: 'right' } as TableCell]),
    { text: formatINR(li.total), alignment: 'right' },
  ])

  const colWidths: (string | number)[] = isIntraState
    ? [20, '*', 55, 35, 60, 65, 55, 55, 65]
    : [20, '*', 55, 35, 60, 65, 65, 65]

  const gstRows: Content[] = isIntraState
    ? [
        { columns: [{ text: '', width: '*' }, { text: 'Taxable Amount:', width: 120, alignment: 'right' }, { text: formatINR(taxable), width: 80, alignment: 'right' }], margin: [0, 2, 0, 0] },
        { columns: [{ text: '', width: '*' }, { text: 'CGST:', width: 120, alignment: 'right' }, { text: formatINR(cgst), width: 80, alignment: 'right' }] },
        { columns: [{ text: '', width: '*' }, { text: 'SGST:', width: 120, alignment: 'right' }, { text: formatINR(sgst), width: 80, alignment: 'right' }] },
      ]
    : [
        { columns: [{ text: '', width: '*' }, { text: 'Taxable Amount:', width: 120, alignment: 'right' }, { text: formatINR(taxable), width: 80, alignment: 'right' }], margin: [0, 2, 0, 0] },
        { columns: [{ text: '', width: '*' }, { text: 'IGST:', width: 120, alignment: 'right' }, { text: formatINR(igst), width: 80, alignment: 'right' }] },
      ]

  const irnSection: Content = invoice.irn
    ? { text: `IRN: ${invoice.irn}`, font: 'Courier', fontSize: 7, margin: [0, 4, 0, 2] }
    : { text: 'IRN: Pending — e-Invoice not yet registered', color: MID_GREY, italics: true, fontSize: 8, margin: [0, 4, 0, 2] }

  const docDef: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [30, 30, 30, 40],
    defaultStyle: { fontSize: 9, font: 'Helvetica' },
    styles: {
      tableHeader: { bold: true, fontSize: 8, fillColor: LIGHT_GREY },
      sectionLabel: { fontSize: 7, color: MID_GREY, bold: true },
      bold: { bold: true },
    },
    footer: (currentPage, pageCount) => ({
      columns: [
        { text: 'This is a computer generated invoice', color: MID_GREY, fontSize: 7, margin: [30, 0, 0, 0] },
        { text: `WareSmart ERP  •  Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST  •  Page ${currentPage}/${pageCount}`, alignment: 'right', color: MID_GREY, fontSize: 7, margin: [0, 0, 30, 0] },
      ],
    }),
    content: [
      {
        table: {
          widths: ['*', 'auto'],
          body: [[
            {
              stack: [
                { text: 'WareSmart ERP', fontSize: 16, bold: true, color: 'white' },
                { text: `GSTIN: ${seller.gstin}  |  PAN: ${seller.pan}`, fontSize: 8, color: '#c8d8e8', margin: [0, 2, 0, 0] },
              ],
              fillColor: BRAND_BLUE,
              margin: [8, 8, 8, 8],
              border: [false, false, false, false],
            },
            {
              stack: [
                { text: 'TAX INVOICE', fontSize: 14, bold: true, color: 'white', alignment: 'right' },
                { text: 'Original for Buyer', fontSize: 8, color: '#c8d8e8', alignment: 'right', margin: [0, 2, 0, 0] },
              ],
              fillColor: BRAND_BLUE,
              margin: [8, 8, 8, 8],
              border: [false, false, false, false],
            },
          ]],
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 8],
      },
      {
        columns: [
          {
            width: '50%',
            stack: [
              { text: 'BILL FROM', style: 'sectionLabel', margin: [0, 0, 0, 3] },
              { text: seller.name, bold: true },
              { text: seller.address || '—', color: MID_GREY },
              { text: `State: ${seller.state}  |  GSTIN: ${seller.gstin}`, color: MID_GREY },
            ],
            margin: [0, 0, 8, 0],
          },
          {
            width: '50%',
            stack: [
              { text: 'BILL TO', style: 'sectionLabel', margin: [0, 0, 0, 3] },
              { text: buyer.name, bold: true },
              ...(buyer.gstin ? [{ text: `GSTIN: ${buyer.gstin}`, color: MID_GREY }] : []),
              ...(buyer.address ? [{ text: buyer.address, color: MID_GREY }] : []),
              ...(buyer.state ? [{ text: `State: ${buyer.state}`, color: MID_GREY }] : []),
            ],
          },
        ],
        margin: [0, 0, 0, 8],
      },
      {
        table: {
          widths: ['*', '*', '*', '*'],
          body: [[
            { stack: [{ text: 'Invoice No.', style: 'sectionLabel' }, { text: invoice.invoiceNumber, bold: true }] },
            { stack: [{ text: 'Invoice Date', style: 'sectionLabel' }, { text: formatDate(invoice.invoiceDate) }] },
            { stack: [{ text: 'SO Number', style: 'sectionLabel' }, { text: soNumber }] },
            { stack: [{ text: 'Status', style: 'sectionLabel' }, { text: invoice.status }] },
          ]],
        },
        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#e2e8f0', paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 4, paddingBottom: () => 4, fillColor: (i) => i === 0 ? LIGHT_GREY : null },
        margin: [0, 0, 0, 8],
      },
      { text: 'LINE ITEMS', style: 'sectionLabel', margin: [0, 0, 0, 3] },
      {
        table: {
          headerRows: 1,
          widths: colWidths,
          body: [lineItemHeaders, ...lineItemRows],
        },
        layout: {
          hLineWidth: (i) => i === 0 || i === 1 ? 1 : 0.5,
          vLineWidth: () => 0,
          hLineColor: () => '#e2e8f0',
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 3,
          paddingBottom: () => 3,
          fillColor: (i) => i === 0 ? LIGHT_GREY : i % 2 === 0 ? '#fafafa' : null,
        },
        margin: [0, 0, 0, 0],
      },
      { canvas: [{ type: 'line', x1: 0, y1: 4, x2: 535, y2: 4, lineWidth: 0.5, lineColor: '#e2e8f0' }] },
      ...gstRows,
      {
        columns: [
          { text: '', width: '*' },
          {
            table: {
              widths: [120, 80],
              body: [[
                { text: 'GRAND TOTAL', bold: true, alignment: 'right', border: [false, true, false, false] },
                { text: formatINR(total), bold: true, alignment: 'right', border: [false, true, false, false] },
              ]],
            },
            layout: { hLineColor: () => BRAND_BLUE, hLineWidth: (i) => i === 0 ? 1 : 0, vLineWidth: () => 0, paddingLeft: () => 4, paddingRight: () => 0, paddingTop: () => 4, paddingBottom: () => 2 },
          },
        ],
        margin: [0, 2, 0, 6],
      },
      {
        fillColor: LIGHT_GREY,
        table: {
          widths: ['*'],
          body: [[{ text: `Amount in Words: ${amountInWords(total)}`, italics: true, fontSize: 8, margin: [6, 4, 6, 4], border: [false, false, false, false] }]],
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 8],
      },
      irnSection,
      {
        columns: [
          {
            stack: [
              { canvas: [{ type: 'rect', x: 0, y: 0, w: 60, h: 60, lineWidth: 1, lineColor: '#cccccc', color: '#f8f8f8' }] },
              { text: 'QR Code\n(e-Invoice)', alignment: 'center', color: MID_GREY, fontSize: 7, margin: [0, 2, 0, 0] },
            ],
            width: 70,
          },
          {
            text: 'QR code will be populated once e-Invoice IRN is registered with the NIC IRP portal.',
            color: MID_GREY,
            fontSize: 7,
            italics: true,
            margin: [8, 20, 0, 0],
          },
        ],
        margin: [0, 0, 0, 8],
      },
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 535, y2: 0, lineWidth: 0.5, lineColor: '#e2e8f0' }], margin: [0, 0, 0, 4] },
      {
        columns: [
          { text: 'Original for Buyer', alignment: 'center', bold: true, fontSize: 8 },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 0, y2: 12, lineWidth: 0.5, lineColor: '#cccccc' }], width: 1 },
          { text: 'Duplicate for Transporter', alignment: 'center', bold: true, fontSize: 8 },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 0, y2: 12, lineWidth: 0.5, lineColor: '#cccccc' }], width: 1 },
          { text: 'Triplicate for Supplier', alignment: 'center', bold: true, fontSize: 8 },
        ],
        margin: [0, 0, 0, 0],
      },
    ],
  }

  return docDef
}
