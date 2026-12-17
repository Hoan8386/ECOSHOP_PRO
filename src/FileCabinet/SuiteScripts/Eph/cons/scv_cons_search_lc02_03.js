/**
 * Nội dung: LC02.3 Item Receipt Document (dont edit)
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
	const ID = "customsearch_scv_lc02_ir_doc";

	const Records = {
		type: "itemreceipt",
		settings:[{"name":"consolidationtype","value":"ACCTTYPE"},{"name":"includeperiodendtransactions","value":"F"}],
		filters:
		[
			["type","anyof","ItemRcpt"], 
			"AND", 
			["custbody_scv_cont_no","noneof","@NONE@"], 
			"AND", 
			["item.tracklandedcost","is","T"]
		],
		columns:
		[
			search.createColumn({name: "internalid", label: "1.id"}),
			search.createColumn({
				name: "formulatext",
				formula: "{number}",
				label: "2.number"
			}),
			search.createColumn({name: "trandate", label: "3.date"}),
			search.createColumn({
				name: "formulatext",
				formula: "nvl({name},{mainname})",
				label: "4.vendor"
			}),
			search.createColumn({name: "currency", label: "5.currency"}),
			search.createColumn({name: "exchangerate", label: "6.exchangerate"}),
			search.createColumn({name: "custbody_scv_cont_no", label: "7.cont_no"}),
			search.createColumn({name: "item", label: "8.item"}),
			search.createColumn({
				name: "formulatext",
				formula: "{memo}",
				label: "9.memo"
			}),
			search.createColumn({name: "quantity", label: "10.qty"}),
			search.createColumn({name: "custcol_scv_total_cbm", label: "11.ttl_cbm"}),
			search.createColumn({
				name: "formulanumeric",
				formula: "abs({fxamount})",
				label: "12.fxamt"
			}),
			search.createColumn({
				name: "formulanumeric",
				formula: "{amount}",
				label: "13.amt"
			}),
			search.createColumn({
				name: "formulanumeric",
				formula: "{line}",
				label: "14.line"
			}),
			search.createColumn({
				name: "formulanumeric",
				formula: "{location.id}",
				label: "15.id_loc"
			}),
			search.createColumn({
				name: "formulatext",
				formula: "case when {accountingperiod.alllocked} = 'T' or {accountingperiod.closed} = 'T' then 'T' else 'F'  end",
				label: "16.close_period"
			}),
			search.createColumn({
				name: "custitem_boc_hscode",
				join: "item",
				label: "17.hs_code"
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
	 * @param {String|Array} _params.cont_no : SS01 Cột <7.cont_no>
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.custpage_subsidiary){
			filters.push(search.createFilter({
				name: "subsidiary", operator: "anyof", values: _params.custpage_subsidiary.toString().split(",")
			}));
		}

		if(!!_params.cont_no && _params.cont_no.length > 0){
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
