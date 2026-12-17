/**
 * Nội dung: LC02.2 Landed Cost Application (dont edit)
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file. FDD LC02 - Landed Cost Allocation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b)
 */
define(['N/search',
	'../cons/scv_cons_search.js',
],
(search,
	constSearch
) => {
	const TYPE = "customrecord_scv_lc_application";
	const ID = "customsearch_scv_lc02_lc_app";

	const Records = {
		type: "customrecord_scv_lc_application",
		filters: [],
		columns:
		[
			search.createColumn({name: "formulanumeric", formula: "{custrecord_scv_lca_item_receipt.internalid}", label: "1.item_receipt_id"}),
			search.createColumn({name: "custrecord_scv_lca_ir_line_key", label: "2.line"}),
			search.createColumn({name: "custrecord_scv_lca_item", label: "3.item"}),
			search.createColumn({name: "custrecord_scv_lca_cost_category", label: "4.cost_cate"}),
			search.createColumn({name: "custrecord_scv_lcs_action", label: "5.action"}),
			search.createColumn({name: "internalid", label: "6.id"})
		]
	}

	const getDataSource = (_params) =>{
		let filters = getFiltersDefault(_params);

		return constSearch.getDataSource_Mixed(ID, filters, [], Records);
	}

	const getDataSourceFetchPage = (_params) =>{
		let filters = getFiltersDefault(_params);

		return constSearch.getDataSourceFetchPage_Mixed(ID, filters, _params, [], Records);
	}

	/**
	 * @param {Object} _params
	 * @param {String} _params.custpage_subsidiary
	 * @param {String} _params.custpage_cont_no
	 * @param {String} _params.item_receipt
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.custpage_subsidiary){
			filters.push(search.createFilter({
				name: "custrecord_scv_lca_subsidiary", operator: "anyof", values: _params.custpage_subsidiary.toString().split(",")
			}));
		}

		if(!!_params.custpage_cont_no){
			filters.push(search.createFilter({
				name: "custrecord_scv_lca_cont_no", operator: "anyof", values: _params.custpage_cont_no.toString().split(",")
			}));
		}

		if(!!_params.item_receipt){
			filters.push(search.createFilter({
				name: "custrecord_scv_lca_item_receipt", operator: "anyof", values: _params.item_receipt.toString().split(",")
			}));
		}

		return filters;
	}

    return {
		ID,
		TYPE,
		Records,
		getDataSource,
		getDataSourceFetchPage,
		getFiltersDefault,
    };
});
