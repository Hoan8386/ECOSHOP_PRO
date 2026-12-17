/**
 * Nội dung: LC01.4 Recorded Landed Cost by Container (dont edit)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
define(['N/search',
	'../cons/scv_cons_search.js',
	'../cons/scv_cons_format.js',
],
(search,
	constSearch,
	constFormat
) => {
	const TYPE = "transaction";
	const ID = "customsearch_scv_lc01_4_rec_cost";

	const Records = {
		type: "transaction",
		filters:
		[
			["type","anyof","PurchOrd"],
			"AND",
			["mainline","is","F"],
			"AND",
			["taxline","is","F"],
			"AND",
			["custcol_scv_lc_cate","noneof","@NONE@"],
			"AND",
			["custcol_scv_cont_no","noneof","@NONE@"]
		],
		columns:
		[
			{
				name: "custcol_scv_cont_no",
				summary: "GROUP",
				label: "1.cont_no"
			},
			{
				name: "custcol_scv_lc_cate",
				summary: "GROUP",
				label: "2.cost_cate"
			},
			{
				name: "formulacurrency",
				summary: "SUM",
				formula: "abs({amount})",
				label: "3.amt"
			},
			{
				name: "trandate",
				summary: "MAX",
				label: "4.last_date"
			},
			{
				name: "subsidiary",
				summary: "GROUP",
				label: "5.subsidiary"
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
	 * @param {Date|String} _params.trandate : ngày IR mới nhất của container, chỉ lấy chi phí ghi nhận trước khi nhận hàng
	 * @param {String|Array} _params.cost_cate : Cost Category (native) của template, so với {custcol_scv_lc_cate.custrecord_scv_lcc_cost_cate}
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.cont_no){
			filters.push(search.createFilter({
				name: "custcol_scv_cont_no", operator: "anyof", values: _params.cont_no.toString().split(",")
			}));
		}

		if(!!_params.trandate){
			filters.push(search.createFilter({
				name: "trandate", operator: "onorbefore",
				values: typeof(_params.trandate) == "string" ? _params.trandate : constFormat.formatDate(_params.trandate)
			}));
		}

		if(!!_params.cost_cate){
			filters.push(search.createFilter({
				name: "custrecord_scv_lcc_cost_cate", join: "custcol_scv_lc_cate", operator: "anyof", values: _params.cost_cate.toString().split(",")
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
