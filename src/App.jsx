import { useState, useEffect } from 'react';
import { P2ODTDataService } from './services/P2ODTDataService';
import dummyCartInfo from './data/dummy-data.json'

import { Button, MinimalHeader } from '@bosch/react.frontend.kit-npm'
import '@bosch/react.frontend.kit-npm/styles/frontend-kit-foundations.css'
import '@bosch/react.frontend.kit-npm/styles/components/atoms/button.css'
import '@bosch/react.frontend.kit-npm/styles/components/organisms/minimalHeader.css'
import '@bosch/react.frontend.kit-npm/styles/brands/bosch/styles/semantic/index.css'
import '@bosch/react.frontend.kit-npm/styles/brands/bosch/styles/components/header.css'
import './review.css'

const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC',
})
const formatDate = (value) => dateFormatter.format(new Date(value))
const formatAmount = (value, data) => new Intl.NumberFormat('de-DE', {
  style: 'currency', currency: data.currency, currencyDisplay: 'symbol', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(value)

const generalInformationFields = [
  { key: 'cartName', label: 'Shopping Cart Name' },
  { key: 'creationDate', label: 'Creation Date', format: formatDate },
  { key: 'totalAmount', label: 'Total Amount', format: (value, data) => data.currency ? formatAmount(value, data) : 'n/a' },
  { key: 'numberOfItems', label: 'Number of Items' },
  { key: 'ongoingApprovalStep', label: 'Ongoing Approval Step' },
  { key: 'companyCode', label: 'Company Code' },
  { key: 'purchasingOrganization', label: 'Purchasing Organization' },
  { key: 'plant', label: 'Plant' },
]

const requesterDetailsFields = [
  { key: 'internalBusinessPartner', label: 'Internal Business Partner' },
  { key: 'department', label: 'Department' },
]

const supplierInformationFields = [
  { key: 'supplierName', label: 'Supplier' },
  { key: 'supplierNumber', label: 'Supplier number' },
  {
    key: 'isStrategicSupplier',
    label: 'Strategic supplier',
    format: (value) => typeof value === 'boolean' ? (
      <span className={`supplier-answer supplier-answer--${value ? 'yes' : 'no'}`}>
        {value ? 'Yes' : 'No'}
      </span>
    ) : '-',
  },
]

const attachmentAnalysisFields = [
  { key: 'attachmentsNumber', label: 'Number of Attachments' },
  { key: 'analysis', label: "Attachment Summary", format: (value) => <ReadOnlyRichText paragraphs={value} /> },
]

function ReadOnlyRichText({ paragraphs }) {
  return (
    <div className="attachment-rich-text">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex}>
          {paragraph.content.map((run, runIndex) => {
            const text = run.italic ? <em>{run.text}</em> : run.text
            return <span key={runIndex}>{run.bold ? <strong>{text}</strong> : text}</span>
          })}
        </p>
      ))}
    </div>
  )
}

function AttributeList({ fields, data, className = '' }) {
  return (
    <dl className={`attribute-list ${className}`}>
      {fields.map(({ key, label, format }) => (
        <div className="attribute" key={key}>
          <dt>{label}</dt>
          <dd>{data[key] == null ? 'n/a' : format ? format(data[key], data) : data[key]}</dd>
        </div>
      ))}
    </dl>
  )
}

function Pane({ id, title, children }) {
  return (
    <section className="pane" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  )
}

function SplitExamination({ data }) {
  const today = new Date()
  const monthFormatter = new Intl.DateTimeFormat('en-GB', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  const currency = { currency: 'EUR' }
  const total = data.months.reduce((sum, month) => sum + Math.round(month.totalAmount * 100), 0) / 100

  return (
    <table className="recommendation-table split-table" aria-label="Split-case examination">
      <thead>
        <tr><th scope="col">Month</th><th scope="col">Requester Name</th><th scope="col">Supplier</th><th scope="col">Total Amount</th></tr>
      </thead>
      <tbody>
        {data.months.map((month, index) => (
          <tr key={index}>
            <th scope="row">{monthFormatter.format(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - index, 1)))}</th>
            <td>{month.requestorName}</td>
            <td>{month.supplier}</td>
            <td className={month.totalAmount > 20000 ? 'split-amount--high' : undefined}>
              {formatAmount(month.totalAmount, currency)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td />
          <td />
          <td />
          <td aria-label={`Total: ${formatAmount(total, currency)}`}>
            {formatAmount(total, currency)}
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

function App() {
  const { userChoice, catalogOption } = dummyCartInfo.catalogRecommendation
  const catalogIsCheaper = userChoice.currency === catalogOption.currency
    && Number.isFinite(userChoice.amount) && Number.isFinite(catalogOption.amount)
    && catalogOption.amount < userChoice.amount

  //Calling P2ODTDataService to fetch DT data
  const [dtData, setDtData] = useState(null);

  //Filling out data: temporary merge of DT data and dummy cart info
  const generalInformationData = {
    ...dummyCartInfo.generalInformation,
    cartName: dtData?.title,
    numberOfItems: dtData?.itemCount,
    ongoingApprovalStep: dtData?.approvalStatus,
    totalAmount: dtData?.requestedTotals?.[0]?.totalAmount,
    currency: dtData?.requestedTotals?.[0]?.currency,
  }
  const requesterDetailsData = {
    internalBusinessPartner: dtData?.requesters?.[0]?.requesterName,
  }
  const supplierInformationData = {
    supplierName: dtData?.suppliers?.[0]?.supplierName,
    supplierNumber: dtData?.suppliers?.[0]?.supplierNumber,
  }
  const attachmentAnalysisData = {
    ...dummyCartInfo.attachmentAnalysis,
    attachmentsNumber: dtData?.attachmentCount,
  }

  useEffect(() => {
    async function DTDataFetching(){
      let response = await P2ODTDataService.fetchDTData();

      if (response.verdict) {
        setDtData(response);
      }
    }

    DTDataFetching();
  }, []);

  return (
    <>
      <MinimalHeader
        id="workflow-header"
        className="app-header"
        pageName={<h1>WorkFlow Cognitive Insights</h1>}
        logo={{ brand: 'bosch', href: '/', 'aria-label': 'Bosch home' }}
      />
      <main className="review-layout">
        <Pane id="general" title="General Information">
          <AttributeList fields={generalInformationFields} data={generalInformationData} />
        </Pane>
        <Pane id="requestor" title="Requester Details">
          <AttributeList fields={requesterDetailsFields} data={requesterDetailsData} />
        </Pane>
        <Pane id="supplier" title="Supplier Information">
          <table className="recommendation-table supplier-table" aria-label="Supplier information">
            <thead>
              <tr>
                {supplierInformationFields.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                {supplierInformationFields.map(({ key, format }) => (
                  <td key={key}>
                    {supplierInformationData[key] == null
                      ? 'n/a'
                      : format ? format(supplierInformationData[key], supplierInformationData) : supplierInformationData[key]}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Pane>
        <Pane id="attachments" title="Attachment Analysis">
          <AttributeList fields={attachmentAnalysisFields} data={attachmentAnalysisData} className="attachment-attributes" />
        </Pane>
        <Pane id="recommendation" title="Catalog availability">
          <table className="recommendation-table" aria-label="Catalog availability">
            <tbody>
              {[dummyCartInfo.catalogRecommendation.userChoice, dummyCartInfo.catalogRecommendation.catalogOption].map((option, index) => (
                <tr key={index}>
                  <th scope="row" aria-label={`Source: ${option.source}`}>{option.source}</th>
                  <td aria-label={`Item: ${option.item}`}>{option.item}</td>
                  <td aria-label={`Supplier: ${option.supplier}`}>{option.supplier}</td>
                  <td
                    className={index === 1 && catalogIsCheaper ? 'catalog-amount--lower' : undefined}
                    aria-label={`Amount: ${formatAmount(option.amount, option)}`}
                  >
                    {formatAmount(option.amount, option)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Pane>
        <Pane id="split" title="Split-case examination">
          <SplitExamination data={dummyCartInfo.splitExamination} />
        </Pane>
        <Pane id="negotiation" title="EasyRFQ Negotiation" />
        <section className="additional-information" aria-label="Request Additional Information">
          <details>
            <summary>Request Additional Information</summary>
            <div className="request-action">
              <Button label="Request Additional Information from IBP{button}" disabled title="Available when the backend is connected" />
            </div>
          </details>
        </section>
      </main>
    </>
  )
}

export default App
