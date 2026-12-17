/**
 * Nội dung: LC01.2 Item Receipt Run Est LC (dont edit)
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
	const TYPE = "transaction";
	const ID = "customsearch_scv_lc01_2_ir_run_est";

	const Records = {
		type: "transaction",
		filters:
		[
			["type","anyof","ItemRcpt"],
			"AND",
			["mainline","is","F"],
			"AND",
			["taxline","is","F"],
			"AND",
			["shipping","is","F"],
			"AND",
			["item.tracklandedcost","is","T"],
			"AND",
			["quantity","isnotempty",""],
			"AND",
			["createdfrom.type","anyof","PurchOrd"],
			"AND",
			["createdfrom.mainline","is","T"],
			"AND",
			["custbody_scv_cont_no","noneof","@NONE@"]
		],
		columns:
		[
			{
				name: "internalid",
				label: "1.id"
			},
			{
				name: "custbody_scv_cont_no",
				label: "2.cont_no"
			},
			{
				name: "trandate",
				label: "3.date"
			},
			{
				name: "subsidiary",
				label: "4.subsidiary"
			},
			{
				name: "entity",
				label: "5.vendor"
			},
			{
				name: "custbody_scv_forwarder",
				label: "6.shipping_vendor"
			},
			{
				name: "currency",
				label: "7.currency"
			},
			{
				name: "custbody_scv_est_lc_done",
				label: "8.est_lc_done"
			},
			{
				name: "line",
				label: "9.line_key"
			},
			{
				name: "item",
				label: "10.item"
			},
			{
				name: "quantity",
				label: "11.quantity"
			},
			{
				name: "custcol_scv_total_cbm",
				label: "12.total_cbm"
			},
			{
				name: "fxamount",
				label: "13.amount_fc"
			},
			{
				name: "amount",
				label: "14.amount"
			},
			{
				name: "location",
				label: "15.location"
			},
			{
				name: "exchangerate",
				label: "16.exchangerate"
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
	 * @param {String|Array} _params.cont_no : danh sách Container lấy từ SS00 (LC01.6)
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.cont_no){
			filters.push(search.createFilter({
				name: "custbody_scv_cont_no", operator: "anyof", values: _params.cont_no.toString().split(",")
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
