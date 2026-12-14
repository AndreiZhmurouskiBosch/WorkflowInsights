import { useState, useEffect } from 'react'
import { P2ODTDataService } from './services/P2ODTDataService'

import { Button, MinimalHeader } from '@bosch/react.frontend.kit-npm'
import '@bosch/react.frontend.kit-npm/styles/frontend-kit-foundations.css'
import '@bosch/react.frontend.kit-npm/styles/components/atoms/button.css'
import '@bosch/react.frontend.kit-npm/styles/components/organisms/minimalHeader.css'
import '@bosch/react.frontend.kit-npm/styles/brands/bosch/styles/semantic/index.css'
import '@bosch/react.frontend.kit-npm/styles/brands/bosch/styles/components/header.css'
import './review.css'

const STATUS_LABELS = {
  available: 'Available',
  partial: 'Partial',
  not_available: 'Not available',
  not_implemented: 'Not yet implemented',
  error: 'Error',
}

function formatMoney(amount, currency) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric) || !currency) {
    return `${amount ?? 'n/a'}${currency ? ` ${currency}` : ''}`
  }
  try {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency,
      currencyDisplay: 'symbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric)
  } catch {
    return `${numeric.toFixed(2)} ${currency}`
  }
}

function formatRequestedTotals(request) {
  const totals = request?.requested_totals
  if (!Array.isArray(totals) || totals.length === 0) {
    return 'n/a'
  }
  const formatted = totals.map((item) => formatMoney(item.amount, item.currency)).join(' + ')
  return request.amounts_complete === false ? `${formatted} (subtotal)` : formatted
}

function formatCartNumber(entry) {
  const prefix = entry.system ? entry.system.toUpperCase() : ''
  const client = entry.client ? ` (${entry.client})` : ''
  return `${prefix} ${entry.number}${client}`.trim()
}

function formatCompleteness(completeness) {
  if (!completeness || typeof completeness !== 'object') return 'n/a'
  const entries = Object.entries(completeness)
  if (entries.length === 0) return 'n/a'
  return entries.map(([source, state]) => `${source}: ${state}`).join(', ')
}

function formatPerson(person) {
  if (person.name && person.id) return `${person.name} (${person.id})`
  return person.name || person.id || 'n/a'
}

function formatBoolean(value) {
  if (typeof value !== 'boolean') return 'n/a'
  return value ? 'Yes' : 'No'
}

function StatusBadge({ status }) {
  if (!status) return null
  return (
    <span className={`status-badge status-badge--${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function CheckNote({ check, label }) {
  if (!check) return null
  return (
    <div className="check-note">
      {label && <span className="check-note__label">{label}:</span>}
      <StatusBadge status={check.status} />
      {check.message && <span className="check-note__message">{check.message}</span>}
    </div>
  )
}

function AttributeList({ items, className = '' }) {
  return (
    <dl className={`attribute-list ${className}`}>
      {items.map(({ key, label, value }) => (
        <div className="attribute" key={key}>
          <dt>{label}</dt>
          <dd>{value == null || value === '' ? 'n/a' : value}</dd>
        </div>
      ))}
    </dl>
  )
}

function RevisionNote({ source, sectionMessage }) {
  if (source?.matches_latest_revision !== false) return null
  const text = source.message || (source.revision
    ? `Evaluated on earlier revision ${source.revision.slice(0, 12)}`
    : 'Evaluated on an earlier cart revision')
  if (sectionMessage && sectionMessage.includes(text)) return null
  return (
    <p className={`field-note${source.status === 'partial' ? ' field-note--warning' : ''}`}>
      {text}
    </p>
  )
}

function Pane({ id, title, status, children }) {
  return (
    <section className="pane" aria-labelledby={`${id}-title`}>
      <div className="pane__header">
        <h2 id={`${id}-title`}>{title}</h2>
        <StatusBadge status={status} />
      </div>
      {children}
    </section>
  )
}

function queryKeyFor(query) {
  return `${query.reference}|${query.system ?? ''}|${query.client ?? ''}`
}

function App() {
  const [query, setQuery] = useState(() => P2ODTDataService.parseLocation(window.location))
  const [inputRef, setInputRef] = useState(() => query.reference)
  const [requestState, setRequestState] = useState({ key: null, response: null })

  const activeKey = query.pathError || !query.reference ? null : queryKeyFor(query)

  useEffect(() => {
    const onPopState = () => {
      const parsed = P2ODTDataService.parseLocation(window.location)
      setQuery(parsed)
      setInputRef(parsed.reference)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!activeKey) return undefined
    const controller = new AbortController()
    let cancelled = false

    P2ODTDataService.fetchInsight({
      reference: query.reference,
      system: query.system,
      client: query.client,
      signal: controller.signal,
    }).then((response) => {
      if (!cancelled && response.code !== 'aborted') {
        setRequestState({ key: activeKey, response })
      }
    })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [activeKey, query.reference, query.system, query.client])

  const navigateTo = (nextQuery) => {
    const targetUrl = P2ODTDataService.buildAppUrl(nextQuery)
    window.history.pushState(null, '', targetUrl)
    const parsed = P2ODTDataService.parseLocation(window.location)
    setQuery(parsed)
    setInputRef(parsed.reference)
  }

  const handleLookupSubmit = (event) => {
    event.preventDefault()
    navigateTo({ reference: inputRef })
  }

  const isLoading = Boolean(activeKey) && requestState.key !== activeKey
  const response = activeKey && requestState.key === activeKey ? requestState.response : null
  const insight = response?.ok ? response.data : null
  const errorMessage = query.pathError || (response && !response.ok ? response.errorMessage : null)
  const errorStatus = response && !response.ok ? response.status : null

  const generalItems = insight ? [
    { key: 'title', label: 'Shopping Cart Name', value: insight.cart?.title },
    { key: 'status', label: 'Status', value: insight.cart?.status },
    { key: 'total', label: 'Total Net Amount', value: formatRequestedTotals(insight.request) },
    { key: 'items', label: 'Number of Items', value: insight.cart?.item_count },
    { key: 'attachments', label: 'Number of Attachments', value: insight.cart?.attachment_count },
    { key: 'wescale', label: 'Wescale UUID', value: insight.cart?.wescale_uuid },
    {
      key: 'numbers',
      label: 'Shopping Cart Numbers',
      value: insight.cart?.shopping_cart_numbers?.length
        ? insight.cart.shopping_cart_numbers.map(formatCartNumber).join(', ')
        : 'n/a',
    },
    { key: 'completeness', label: 'Source Completeness', value: formatCompleteness(insight.cart?.completeness) },
  ] : []

  const requesters = insight?.request?.requesters ?? []
  const suppliers = insight?.supplier_status?.suppliers ?? []
  const pruefbogen = insight?.mandatory_documents?.pruefbogen
  const splitCase = insight?.split_case
  const catalogue = insight?.catalogue
  const missedSavings = insight?.missed_savings
  const summarySource = insight?.sources?.summary
  const splitSource = insight?.sources?.split_case
  const sources = insight?.sources ? Object.entries(insight.sources) : []

  return (
    <>
      <MinimalHeader
        id="workflow-header"
        className="app-header"
        pageName={<h1>WorkFlow Cognitive Insights</h1>}
        logo={{ brand: 'bosch', href: '/', 'aria-label': 'Bosch home' }}
      />
      <main className="review-layout">
        <form className="lookup-bar" onSubmit={handleLookupSubmit} aria-label="Shopping cart lookup">
          <label className="lookup-bar__label" htmlFor="cart-reference-input">
            Shopping Cart ID (Wescale UUID or PHL/SRM number)
          </label>
          <div className="lookup-bar__controls">
            <input
              id="cart-reference-input"
              className="lookup-bar__input"
              type="text"
              value={inputRef}
              onChange={(event) => setInputRef(event.target.value)}
              placeholder="e.g. 427d5924-a161-47f9-a273-23c6094224e4"
              autoComplete="off"
            />
            <Button type="submit" label="Load Insight" />
          </div>
        </form>

        {!query.reference && !errorMessage && (
          <section className="pane status-pane" aria-live="polite">
            <p className="status-pane__text">
              Open a shopping cart directly at <code>/&lt;wescale-uuid&gt;</code> (or{' '}
              <code>/&lt;cart-number&gt;?system=phl&amp;client=011</code>), or enter a reference above.
            </p>
          </section>
        )}

        {isLoading && (
          <section className="pane status-pane" aria-live="polite">
            <p className="status-pane__text">
              Loading shopping cart insight for <code>{query.reference}</code>...
            </p>
          </section>
        )}

        {errorMessage && !isLoading && (
          <section className="pane status-pane status-pane--error" role="alert">
            <h2>Unable to load shopping cart insight</h2>
            <p className="status-pane__text">
              {errorStatus ? `HTTP ${errorStatus}: ` : ''}
              {errorMessage}
            </p>
          </section>
        )}

        {insight && !isLoading && (
          <>
            <Pane id="general" title="General Information">
              <AttributeList items={generalItems} />
            </Pane>

            <Pane id="requestor" title="Requester Details" status={insight.request?.status}>
              {requesters.length > 0 ? (
                <table className="recommendation-table" aria-label="Requester details">
                  <thead>
                    <tr>
                      <th scope="col">Person</th>
                      <th scope="col">Role</th>
                      <th scope="col">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requesters.map((person, index) => (
                      <tr key={`${person.id ?? person.name ?? index}-${person.role}`}>
                        <td>{formatPerson(person)}</td>
                        <td>{person.role === 'creator' ? 'Creator (fallback)' : 'Requester'}</td>
                        <td><code>{person.source_field}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="empty-note">No requester or creator identified in the canonical cart.</p>
              )}

              <div className="sub-section">
                <div className="sub-section__header">
                  <h3>Requester Justification</h3>
                  <StatusBadge status={insight.request?.justification?.status} />
                </div>
                {insight.request?.justification?.text ? (
                  <div className="attachment-rich-text">
                    <p>{insight.request.justification.text}</p>
                    {insight.request.justification.truncated && (
                      <p className="field-note">Text truncated to API display limit.</p>
                    )}
                  </div>
                ) : (
                  <p className="empty-note">
                    {insight.request?.justification?.message || 'Not available.'}
                  </p>
                )}
              </div>
            </Pane>

            <Pane id="supplier" title="Supplier Information" status={insight.supplier_status?.status}>
              {suppliers.length > 0 ? (
                <table className="recommendation-table supplier-table" aria-label="Supplier information">
                  <thead>
                    <tr>
                      <th scope="col">Supplier</th>
                      <th scope="col">Supplier Number</th>
                      <th scope="col">Strategic Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {suppliers.map((supplier, index) => (
                      <tr key={supplier.code || supplier.name || index}>
                        <td>{supplier.name || 'n/a'}</td>
                        <td>{supplier.code || 'n/a'}</td>
                        <td>
                          <StatusBadge status={insight.supplier_status?.strategic_classification?.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="empty-note">No supplier recorded in the canonical cart.</p>
              )}
            </Pane>

            <Pane id="attachments" title="Summary & Attachment Analysis" status={insight.summary?.status}>
              <AttributeList
                className="attachment-attributes"
                items={[
                  { key: 'count', label: 'Number of Attachments', value: insight.cart?.attachment_count },
                  {
                    key: 'summary',
                    label: 'Cart & Attachment Summary',
                    value: insight.summary?.text ? (
                      <div className="attachment-rich-text">
                        <p>{insight.summary.text}</p>
                        {insight.summary.message && <p className="field-note">{insight.summary.message}</p>}
                        {insight.summary.truncated && (
                          <p className="field-note">Summary truncated to API display limit.</p>
                        )}
                      </div>
                    ) : (
                      <p className="empty-note">{insight.summary?.message || 'Summary not yet available.'}</p>
                    ),
                  },
                ]}
              />
              <RevisionNote source={summarySource} sectionMessage={insight.summary?.message} />
            </Pane>

            <Pane id="mandatory-documents" title="Mandatory Documents" status={pruefbogen?.status}>
              <AttributeList
                items={[
                  { key: 'required', label: 'Prüfbogen Required', value: formatBoolean(pruefbogen?.required) },
                  { key: 'present', label: 'Prüfbogen Present', value: formatBoolean(pruefbogen?.present) },
                  {
                    key: 'criteria',
                    label: 'Meets Template Criteria',
                    value: formatBoolean(pruefbogen?.meets_criteria),
                  },
                  { key: 'missing', label: 'Prüfbogen Missing', value: formatBoolean(pruefbogen?.missing) },
                ]}
              />
              {pruefbogen?.present === true && pruefbogen?.meets_criteria === false && (
                <p className="field-note field-note--warning">
                  Prüfbogen is present, but does not meet the current template criteria.
                </p>
              )}
              {pruefbogen?.message && <p className="field-note">{pruefbogen.message}</p>}
              <RevisionNote source={summarySource} sectionMessage={pruefbogen?.message} />
              <CheckNote check={insight.mandatory_documents?.other_documents} label="Other Mandatory Documents" />
            </Pane>

            <Pane id="recommendation" title="Catalog Availability" status={catalogue?.status}>
              {catalogue?.item_count != null ? (
                <>
                  <AttributeList
                    items={[
                      { key: 'total', label: 'Total Evaluated Items', value: catalogue.item_count },
                      { key: 'cat', label: 'Catalogue Items', value: catalogue.catalogue_item_count },
                      { key: 'noncat', label: 'Non-Catalogue Items', value: catalogue.non_catalogue_item_count },
                      { key: 'unknown', label: 'Unknown Classification', value: catalogue.unknown_item_count },
                    ]}
                  />
                  {catalogue.message && <p className="field-note">{catalogue.message}</p>}
                </>
              ) : (
                <p className="empty-note">{catalogue?.message || 'Catalogue classification not available.'}</p>
              )}
              <RevisionNote source={summarySource} sectionMessage={catalogue?.message} />
              <CheckNote check={catalogue?.preferred_item} label="Preferred Item" />
              <CheckNote check={catalogue?.best_price} label="Best Price" />
            </Pane>

            <Pane id="split" title="Split-Case Examination" status={splitCase?.status}>
              {splitCase?.status === 'available' || splitCase?.status === 'partial' ? (
                <>
                  <AttributeList
                    items={[
                      { key: 'detected', label: 'Split Detected', value: formatBoolean(splitCase.detected) },
                      { key: 'verdict', label: 'Verdict', value: splitCase.verdict },
                      { key: 'risk', label: 'Risk Band', value: splitCase.risk_band },
                      { key: 'findings', label: 'Findings', value: splitCase.finding_count },
                      { key: 'relatedCount', label: 'Related Carts', value: splitCase.related_cart_count },
                    ]}
                  />
                  {splitCase.rationale && (
                    <div className="sub-section">
                      <h3>Rationale</h3>
                      <div className="attachment-rich-text">
                        <p>{splitCase.rationale}</p>
                        {splitCase.rationale_truncated && (
                          <p className="field-note">Rationale truncated to API display limit.</p>
                        )}
                      </div>
                    </div>
                  )}
                  {splitCase.related_carts?.length > 0 && (
                    <div className="sub-section">
                      <h3>Related Shopping Carts</h3>
                      <ul className="related-cart-list">
                        {splitCase.related_carts.map((related, index) => {
                          const firstNumber = related.shopping_cart_numbers?.[0]
                          const label = related.shopping_cart_numbers?.length
                            ? related.shopping_cart_numbers.map(formatCartNumber).join(', ')
                            : related.cart_uid || `Cart #${index + 1}`
                          return (
                            <li key={related.cart_uid || label}>
                              {firstNumber ? (
                                <a
                                  href={P2ODTDataService.buildAppUrl({
                                    reference: firstNumber.number,
                                    system: firstNumber.system,
                                    client: firstNumber.client,
                                  })}
                                  onClick={(event) => {
                                    event.preventDefault()
                                    navigateTo({
                                      reference: firstNumber.number,
                                      system: firstNumber.system,
                                      client: firstNumber.client,
                                    })
                                  }}
                                >
                                  {label}
                                </a>
                              ) : (
                                <span>{label}</span>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                  {splitCase.message && <p className="field-note">{splitCase.message}</p>}
                </>
              ) : (
                <p className="empty-note">{splitCase?.message || 'Split-case check not available.'}</p>
              )}
              <RevisionNote source={splitSource} sectionMessage={splitCase?.message} />
              <CheckNote check={splitCase?.supplier_history_12_months} label="12-Month Supplier History" />
            </Pane>

            <Pane id="negotiation" title="Missed Savings & EasyRFQ" status={missedSavings?.status}>
              {typeof missedSavings?.easyrfx_started_not_used === 'boolean' ? (
                <>
                  <AttributeList
                    items={[
                      {
                        key: 'easyrfx',
                        label: 'EasyRFx Started but Not Used',
                        value: formatBoolean(missedSavings.easyrfx_started_not_used),
                      },
                      {
                        key: 'affected',
                        label: 'Affected Items',
                        value: missedSavings.affected_item_count,
                      },
                    ]}
                  />
                  {missedSavings.message && <p className="field-note">{missedSavings.message}</p>}
                </>
              ) : (
                <p className="empty-note">{missedSavings?.message || 'EasyRFx indicator not available.'}</p>
              )}
              <RevisionNote source={summarySource} sectionMessage={missedSavings?.message} />
              <CheckNote
                check={missedSavings?.negotiation_proposed_but_not_used}
                label="Negotiation Proposed but Not Used"
              />
              <CheckNote check={missedSavings?.estimated_savings} label="Estimated Savings" />
            </Pane>

            <section className="additional-information" aria-label="Request Additional Information">
              <details>
                <summary>Request Additional Information</summary>
                <div className="request-action">
                  <Button
                    label="Request Additional Information from IBP"
                    disabled
                    title="Available when the backend workflow action is connected"
                  />
                </div>
              </details>
            </section>

            <section className="additional-information" aria-label="Enrichment Provenance">
              <details>
                <summary>Data Provenance</summary>
                <div className="provenance-body">
                  <AttributeList
                    items={[
                      { key: 'cartUid', label: 'Canonical Cart UID', value: <code>{insight.cart?.cart_uid}</code> },
                      { key: 'revision', label: 'Revision', value: <code>{insight.cart?.revision}</code> },
                      ...sources.map(([name, source]) => ({
                        key: `source-${name}`,
                        label: `Enrichment: ${name}`,
                        value: (
                          <span>
                            <StatusBadge status={source.status} />{' '}
                            {source.generated_at ? `(${source.generated_at})` : ''}
                            {source.revision ? (
                              <>
                                {' '}
                                rev <code>{source.revision.slice(0, 12)}</code>
                              </>
                            ) : null}
                            {source.message ? ` — ${source.message}` : ''}
                          </span>
                        ),
                      })),
                    ]}
                  />
                </div>
              </details>
            </section>
          </>
        )}
      </main>
    </>
  )
}

export default App
