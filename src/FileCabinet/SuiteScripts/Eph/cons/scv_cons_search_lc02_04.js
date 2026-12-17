/**
 * Nội dung: LC02.4 Search HS Code (dont edit)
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
	const TYPE = "customrecord_scv_ite_glo_ins_sys_mtn";
	const ID = "customsearch_scv_lc02_hs_code";

	const Records = {
		type: "customrecord_scv_ite_glo_ins_sys_mtn",
		filters:
		[
			["isinactive","is","F"],
			"AND",
			["custrecord_scv_ima_ite_hs_code","noneof","@NONE@"],
			"AND",
			["custrecord_scv_ima_ite_hs_code.custrecord_boc_hscode_sstrate","isnotempty",""]
		],
		columns:
		[
			search.createColumn({name: "custrecord_scv_ima_ite_item_rel", label: "1.item"}),
			search.createColumn({name: "custrecord_scv_ima_ite_hs_code", label: "2.hs_code"}),
			search.createColumn({
				name: "formulanumeric",
				formula: "{custrecord_scv_ima_ite_hs_code.custrecord_boc_hscode_importduty}/100",
				label: "3.importduty"
			}),
			search.createColumn({
				name: "formulanumeric",
				formula: "{custrecord_scv_ima_ite_hs_code.custrecord_boc_hscode_sstrate}/100",
				label: "4.sst"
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
	 * @param {String} _params.des_origins : Subsidiary.Destination Origins
	 * @param {String|Array} _params.item : SS03 Cột <8.item>
	 */
	const getFiltersDefault = (_params = {}) =>{
		let filters = [];

		if(!!_params.des_origins){
			filters.push(search.createFilter({
				name: "custrecord_scv_ite_des_origins", operator: "anyof", values: _params.des_origins.toString().split(",")
			}));
		}

		if(!!_params.item && _params.item.length > 0){
			filters.push(search.createFilter({
				name: "custrecord_scv_ima_ite_item_rel", operator: "anyof", values: _params.item.toString().split(",")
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
