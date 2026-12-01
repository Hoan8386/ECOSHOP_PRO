/**
 * Nội dung: 
 * =======================================================================================
 *  Date                Author                  Description
 *  18 Sep 2025         Phu Pham                Init & create file
 */
define([
	'N/search',
	'../cons/scv_cons_search.js',
],
function(
	search,
	constSearch,
) {
	const ID = "customsearch_scv_ir_maxdate";

	const RECORDS = {}

	const getDataSource = (params) => {
		const filters = addFilters(params);
		return constSearch.getDataSource(ID, filters, [], RECORDS);
	}

	const addFilters = (params = {}) => {
        let filters = [];

        if (params.createdfrom) {
            filters.push(search.createFilter({
				name: "createdfrom", 
				operator: "anyof", 
				values: params.createdfrom
			}));
        }

        return filters;
    };

    return {
		ID,
		TYPE: "itemreceipt",
		RECORDS,
		getDataSource
    };
    
});
