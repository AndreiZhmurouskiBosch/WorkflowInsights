//import credentials from '../data/credentials.json';

export class P2ODTDataService {
    // URL construction for API requests
    static URLbase = 'https://p2o-dt-data-api-ci-ibuy-accounting.apps.de3pro.osh.ipz001.internal.bosch.cloud';
    static URLmethod = 'api/v1/data/shopping-carts';
    static URLsubCategory = 'insight';

    static async fetchDTData(){
        //Preparing URL parameters from the inbound call
        const URLinboundParameters = new URLSearchParams(window.location.search);
        const shoppingCartId = URLinboundParameters.get('SCID');
        const system = URLinboundParameters.get('system');
        const client = URLinboundParameters.get('client');

        // Validating inbound parameters
        //if (!shoppingCartId || !system || !client) {
        //    throw new Error('Missing required inbound parameters: SCID, system, or client');
        //}

        //Preparing URL parameters for outbound API request
        const URLoutboundParameters = new URLSearchParams({
            system: system,
            client: client
        });

        // Core response
        const responseContainer = {
            verdict: false,       // Reason Code
            errorMessage: null,   // Error message if any

            // Response content
            title: null,
            approvalStatus: null,
            itemCount: null,
            attachmentCount: null,
            requesters: [],
            requesterCount: null,
            requestedTotals: [],
            suppliers: [],
            supplierCount: null
        };

        try {
            const response = await fetch(`${P2ODTDataService.URLbase}/${P2ODTDataService.URLmethod}/${shoppingCartId}/${P2ODTDataService.URLsubCategory}?${URLoutboundParameters}`,
                {
                    method: 'GET',
                    headers: {
                        [credentials.key_type]: credentials.api_key,
                        'Accept': 'application/json'
                    }
                }
            );

            if(!response.ok){
                throw new Error(`Failed to fetch Digital Twin data: ${response.status} ${response.statusText}`);
            }

            const jsonResponse = await response.json();

            //Validation of the response content
            
            //Assignment of the response content from the API response
            responseContainer.title = jsonResponse.cart.title;
            responseContainer.approvalStatus = jsonResponse.cart.status;
            responseContainer.itemCount = jsonResponse.cart.item_count;
            responseContainer.attachmentCount = jsonResponse.cart.attachment_count;

            responseContainer.requesters = jsonResponse.request.requesters.map((item) => {
                // Perform any necessary transformation on each requester item here
                return {
                    requesterName: item.name,
                    requesterRole: item.role
                };
            });
            responseContainer.requesterCount = jsonResponse.request.requester_count;
            responseContainer.requestedTotals = jsonResponse.request.requested_totals.map((item) => { 
                return {
                    totalAmount: item.amount,
                    currency: item.currency
                };
            });

            responseContainer.suppliers = jsonResponse.supplier_status.suppliers.map((item) => {
                return {
                    supplierNumber: item.code,
                    supplierName: item.name
                };
            });
            responseContainer.supplierCount = jsonResponse.supplier_status.supplier_count;

            //Finally, Reason Code is set
            responseContainer.verdict = true;

        } catch (error) {
            responseContainer.errorMessage = error.message; 
        }
        return responseContainer;
    }    
}