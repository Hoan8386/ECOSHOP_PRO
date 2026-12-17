/**
 * Nội dung: LC01.5 Landed Cost Application by Container (dont edit)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
define(['N/search',
	'../cons/scv_cons_search.js',
],
(search,
	constSearch
) => {
	const TYPE = "customrecord_scv_lc_application";
	const ID = "customsearch_scv_lc01_5_lca";

	const Records = {
		type: "customrecord_scv_lc_application",
		filters:
		[
			["isinactive","is","F"],
			"AND",
			["custrecord_scv_lcs_action","anyof","1","2"]
		],
		columns:
		[
			{
				name: "formulanumeric",
				summary: "GROUP",
				formula: "{custrecord_scv_lca_item_receipt.id}",
				label: "1.item_receipt"
			},
			{
				name: "custrecord_scv_lca_ir_line_key",
				summary: "GROUP",
				label: "2.line_key"
			},
			{
				name: "custrecord_scv_lca_item",
				summary: "GROUP",
				label: "3.item"
			},
			{
				name: "custrecord_scv_lca_cost_category",
				summary: "GROUP",
				label: "4.cost_cate"
			},
			{
				name: "custrecord_scv_lca_cont_no",
				summary: "GROUP",
				label: "5.cont_no"
			},
			{
				name: "formulanumeric",
				summary: "SUM",
				formula: "case when {custrecord_scv_lcs_action} = 'estimate' then NVL({custrecord_scv_lca_amt},0) else 0 end",
				label: "6.est_amt"
			},
			{
				name: "formulanumeric",
				summary: "SUM",
				formula: "case when {custrecord_scv_lcs_action} = 'actual' then NVL({custrecord_scv_lca_amt},0) else 0 end",
				label: "7.actual_amt"
			},
			{
				name: "formulanumeric",
				summary: "MAX",
				formula: "case when {custrecord_scv_lcs_action} = 'estimate' then {internalid} end",
				label: "8.est_id"
			},
			{
				name: "formulanumeric",
				summary: "SUM",
				formula: "case when {custrecord_scv_lcs_action} = 'actual' then 1 else 0 end",
				label: "9.actual_count"
			}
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
	 * @param {String|Array} _params.cont_no
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.cont_no){
			filters.push(search.createFilter({
				name: "custrecord_scv_lca_cont_no", operator: "anyof", values: _params.cont_no.toString().split(",")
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
