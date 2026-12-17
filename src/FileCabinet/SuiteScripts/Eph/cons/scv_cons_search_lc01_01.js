/**
 * Nội dung: LC01.1 Estmated Landed Cost Temp (dont edit)
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file. FDD LC01 - Estimated Landed Cost, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmja4k)
 *  08 Dec 2026         Huy Pham                Thêm cột 12.component. FDD LC01 v2 - Schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
define(['N/search',
	'../cons/scv_cons_search.js',
	'../cons/scv_cons_format.js',
],
(search,
	constSearch,
	constFormat
) => {
	const TYPE = "customrecord_scv_elct_d";
	const ID = "customsearch_scv_lc01_1_est_lc";

	const Records = {
		type: "customrecord_scv_elct_d",
		filters:
		[
			["isinactive","is","F"],
			"AND",
			["custrecord_scv_elct_temp_d.isinactive","is","F"]
		],
		columns:
		[
			{
				name: "internalid",
				join: "custrecord_scv_elct_temp_d",
				label: "1.id"
			},
			{
				name: "custrecord_scv_elct_cost_cate_d",
				label: "2.cost_cate"
			},
			{
				name: "custrecord_scv_elct_amt_rate_d",
				label: "3.by_amt/unitprice"
			},
			{
				name: "custrecord_scv_elct_allo_method_d",
				label: "4.method"
			},
			{
				name: "custrecord_scv_elct_rate_d",
				label: "5.unit/price"
			},
			{
				name: "custrecord_scv_elct_amt_d",
				label: "6.amt"
			},
			{
				name: "custrecord_scv_elct_vendor",
				join: "custrecord_scv_elct_temp_d",
				label: "7.vendor",
				sort: "ASC"
			},
			{
				name: "custrecord_scv_elct_fr_dte",
				join: "custrecord_scv_elct_temp_d",
				label: "8.frdate"
			},
			{
				name: "custrecord_scv_elct_to_dte",
				join: "custrecord_scv_elct_temp_d",
				label: "9.todate",
				sort: "ASC"
			},
			{
				name: "custrecord_scv_elct_loc_d",
				label: "10.location",
				sort: "ASC"
			},
			{
				name: "internalid",
				label: "11.id_detail"
			},
			{
				name: "custrecord_scv_elct_component_d",
				label: "12.component"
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
	 * @param {String} _params.subsidiary
	 * @param {String} _params.entity : vendor, template có vendor = null cũng được lấy
	 * @param {Date|String} _params.trandate
	 * @param {String} _params.currency
	 * @param {String} _params.location : template detail có location = null cũng được lấy
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.subsidiary){
			filters.push(search.createFilter({
				name: "custrecord_scv_elct_sub", join: "custrecord_scv_elct_temp_d", operator: "anyof", values: _params.subsidiary.toString().split(",")
			}));
		}

		if("entity" in _params){
			filters.push(search.createFilter({
				name: "custrecord_scv_elct_vendor", join: "custrecord_scv_elct_temp_d", operator: "anyof", values: getValuesAnyOrNull(_params.entity)
			}));
		}

		if(!!_params.trandate){
			let trandate = typeof(_params.trandate) == "string" ? _params.trandate : constFormat.formatDate(_params.trandate);
			let trandateChar = constFormat.dateToChar(_params.trandate, "YYYYMMDD");
			let fieldToDate = "{custrecord_scv_elct_temp_d.custrecord_scv_elct_to_dte}";

			filters.push(search.createFilter({
				name: "custrecord_scv_elct_fr_dte", join: "custrecord_scv_elct_temp_d", operator: "onorbefore", values: trandate
			}));

			//To Date: on or after OR null
			filters.push(search.createFilter({
				name: "formulanumeric", operator: "equalto", values: 1,
				formula: `CASE WHEN ${fieldToDate} IS NULL OR TRUNC(${fieldToDate}) >= TO_DATE('${trandateChar}', 'YYYYMMDD') THEN 1 ELSE 0 END`
			}));
		}

		if(!!_params.currency){
			filters.push(search.createFilter({
				name: "custrecord_scv_elct_currency", join: "custrecord_scv_elct_temp_d", operator: "anyof", values: _params.currency.toString().split(",")
			}));
		}

		if("location" in _params){
			filters.push(search.createFilter({
				name: "custrecord_scv_elct_loc_d", operator: "anyof", values: getValuesAnyOrNull(_params.location)
			}));
		}

		return filters;
	}

	const getValuesAnyOrNull = (_value) =>{
		let values = ["@NONE@"];

		if(!!_value){
			values = values.concat(_value.toString().split(","));
		}

		return values;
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
