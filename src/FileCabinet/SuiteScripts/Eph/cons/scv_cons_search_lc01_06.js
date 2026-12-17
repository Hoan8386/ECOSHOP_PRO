/**
 * Nội dung: LC01.6 Item Receipt Est LC Trigger (dont edit)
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
	const ID = "customsearch_scv_lc01_6_ir_trigger";

	const Records = {
		type: "transaction",
		filters:
		[
			["type","anyof","ItemRcpt"],
			"AND",
			["mainline","is","T"],
			"AND",
			["createdfrom.type","anyof","PurchOrd"],
			"AND",
			["createdfrom.mainline","is","T"],
			"AND",
			["custbody_scv_cont_no","noneof","@NONE@"],
			"AND",
			["custbody_scv_forwarder","noneof","@NONE@"],
			"AND",
			["formulanumeric: case when TRUNC({datecreated}) = TRUNC({today}) or NVL({custbody_scv_est_lc_done},'F') = 'F' then 1 else 0 end","equalto","1"]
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
				name: "datecreated",
				label: "3.date_created",
				sort: "ASC"
			},
			{
				name: "custbody_scv_est_lc_done",
				label: "4.est_lc_done"
			},
			{
				name: "trandate",
				label: "5.date"
			},
			{
				name: "subsidiary",
				label: "6.subsidiary"
			},
			{
				name: "entity",
				label: "7.vendor"
			},
			{
				name: "custbody_scv_forwarder",
				label: "8.shipping_vendor"
			},
			{
				name: "currency",
				label: "9.currency"
			},
			{
				name: "location",
				label: "10.location"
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
	 * @param {String} _params.custpage_subsidiary
	 * @param {String|Array} _params.custpage_cont_no
	 * @param {String} _params.custpage_fromdate : Date của IR
	 * @param {String} _params.custpage_todate : Date của IR
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.custpage_subsidiary){
			filters.push(search.createFilter({
				name: "subsidiary", operator: "anyof", values: _params.custpage_subsidiary.toString().split(",")
			}));
		}

		if(!!_params.custpage_cont_no && _params.custpage_cont_no.length > 0){
			filters.push(search.createFilter({
				name: "custbody_scv_cont_no", operator: "anyof", values: _params.custpage_cont_no.toString().split(",")
			}));
		}

		if(!!_params.custpage_fromdate){
			filters.push(search.createFilter({
				name: "trandate", operator: "onorafter", values: _params.custpage_fromdate
			}));
		}

		if(!!_params.custpage_todate){
			filters.push(search.createFilter({
				name: "trandate", operator: "onorbefore", values: _params.custpage_todate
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
