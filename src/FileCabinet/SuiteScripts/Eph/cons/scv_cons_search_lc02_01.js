/**
 * Nội dung: LC02.1 Landed Cost Document (dont edit)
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
	const TYPE = "transaction";
	const ID = "customsearch_scv_lc02_lc_doc";

	const Records = {
		type: "transaction",
		filters:
		[
			["type","anyof","VendBill","Check","Journal"],
			"AND",
			["custcol_scv_lc_cate","noneof","@NONE@"],
			"AND",
			["custcol_scv_cont_no","noneof","@NONE@"]
		],
		columns:
		[
			search.createColumn({name: "internalid", summary: "GROUP", label: "1.id"}),
			search.createColumn({name: "formulatext", summary: "GROUP", formula: "{number}", label: "2.number"}),
			search.createColumn({name: "trandate", summary: "GROUP", label: "3.date"}),
			search.createColumn({name: "formulatext", summary: "GROUP", formula: "nvl({name},{mainname})", label: "4.vendor"}),
			search.createColumn({name: "currency", summary: "GROUP", label: "5.currency"}),
			search.createColumn({name: "exchangerate", summary: "GROUP", label: "6.exchangerate"}),
			search.createColumn({name: "custcol_scv_cont_no", summary: "GROUP", label: "7.cont_no"}),
			search.createColumn({name: "formulatext", summary: "MAX", formula: "{memo}", label: "8.memo"}),
			search.createColumn({
				name: "custrecord_scv_lcc_cost_cate",
				join: "CUSTCOL_SCV_LC_CATE",
				summary: "GROUP",
				label: "9.cost_cate"
			}),
			search.createColumn({
				name: "custrecord_scv_lcc_allo_method",
				join: "CUSTCOL_SCV_LC_CATE",
				summary: "GROUP",
				label: "10.allo_method"
			}),
			search.createColumn({
				name: "formulanumeric",
				summary: "SUM",
				formula: "case when {subsidiary.custrecord_scv_incl_vat} = 'T' then abs({fxamount}) + nvl(abs(round({taxamount}/{exchangerate},2)),0) else abs({fxamount}) end",
				label: "11.fxamt"
			}),
			search.createColumn({
				name: "formulanumeric",
				summary: "SUM",
				formula: "case when {subsidiary.custrecord_scv_incl_vat} = 'T' then abs({amount}) + nvl(abs({taxamount}),0) else abs({amount}) end",
				label: "12.amt"
			})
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
	 * @param {String} _params.custpage_vendor : so sánh với nvl({name},{mainname})
	 * @param {String} _params.custpage_fromdate
	 * @param {String} _params.custpage_todate
	 * @param {String} _params.custpage_cost_cate
	 * @param {String} _params.custpage_tranid : contains {number}
	 * @param {String|Array} _params.internalid
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.custpage_subsidiary){
			filters.push(search.createFilter({
				name: "subsidiary", operator: "anyof", values: _params.custpage_subsidiary.toString().split(",")
			}));
		}

		if(!!_params.custpage_cont_no){
			filters.push(search.createFilter({
				name: "custcol_scv_cont_no", operator: "anyof", values: _params.custpage_cont_no.toString().split(",")
			}));
		}

		if(!!_params.custpage_vendor){
			let arrVendor = _params.custpage_vendor.toString().split(",").map(_id => _id * 1).filter(_id => !!_id);

			if(arrVendor.length > 0){
				filters.push(search.createFilter({
					name: "formulanumeric", operator: "equalto", values: 1,
					formula: `CASE WHEN NVL({name.id},{mainname.id}) IN (${arrVendor.join(",")}) THEN 1 ELSE 0 END`
				}));
			}
		}

		if(!!_params.custpage_fromdate && !!_params.custpage_todate){
			filters.push(search.createFilter({
				name: "trandate", operator: "within", values: [_params.custpage_fromdate, _params.custpage_todate]
			}));
		}
		else if(!!_params.custpage_fromdate){
			filters.push(search.createFilter({
				name: "trandate", operator: "onorafter", values: _params.custpage_fromdate
			}));
		}
		else if(!!_params.custpage_todate){
			filters.push(search.createFilter({
				name: "trandate", operator: "onorbefore", values: _params.custpage_todate
			}));
		}

		if(!!_params.custpage_cost_cate){
			filters.push(search.createFilter({
				name: "custrecord_scv_lcc_cost_cate", join: "custcol_scv_lc_cate", operator: "anyof", values: _params.custpage_cost_cate.toString().split(",")
			}));
		}

		if(!!_params.custpage_tranid){
			filters.push(search.createFilter({
				name: "formulatext", operator: "contains", values: _params.custpage_tranid.toString().trim(),
				formula: "{number}"
			}));
		}

		if(!!_params.internalid && _params.internalid.length > 0){
			filters.push(search.createFilter({
				name: "internalid", operator: "anyof", values: _params.internalid.toString().split(",")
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
