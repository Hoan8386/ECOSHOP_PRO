/**
 * Nội dung: Estimated Landed Cost Template (customrecord_scv_est_landed_cost_temp)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC05 v4 - Estimated Landed Cost Template Validation (R3, R4), from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
 */
define(['N/search', 'N/format'],
(search, format) => {
	const TYPE = "customrecord_scv_est_landed_cost_temp";

	const Records = {};

	const MAX_OVERLAP_SHOW = 5;

	/**
	 * R3: From Date <= To Date
	 */
	const getMessageR3 = (_frDate, _toDate) =>{
		if(!_frDate || !_toDate) return "";

		return _frDate.getTime() > _toDate.getTime() ? "From Date must be on or before To Date." : "";
	}

	/**
	 * R4 - SS01: template khác (không Inactive) cùng Currency, có Subsidiary chung, cùng Vendor (Vendor trống => template Vendor trống),
	 * From Date - To Date giao nhau (tính cả biên; To Date trống = không có ngày kết thúc)
	 */
	const getMessageR4 = (_objTemp) =>{
		if(_objTemp.isinactive || !_objTemp.currency || _objTemp.subsidiary.length == 0 || !_objTemp.frDate) return "";

		let filters = [
			["isinactive", "is", "F"],
			"AND", ["custrecord_scv_elct_currency", "anyof", _objTemp.currency],
			"AND", ["custrecord_scv_elct_sub", "anyof", _objTemp.subsidiary],
			"AND", ["custrecord_scv_elct_vendor", "anyof", _objTemp.vendor || "@NONE@"],
			"AND", [
				["custrecord_scv_elct_to_dte", "onorafter", format.format({value: _objTemp.frDate, type: format.Type.DATE})],
				"OR", ["custrecord_scv_elct_to_dte", "isempty", ""],
			],
		];
		if(!!_objTemp.id){
			filters.push("AND", ["internalid", "noneof", _objTemp.id]);
		}
		if(!!_objTemp.toDate){
			filters.push("AND", ["custrecord_scv_elct_fr_dte", "onorbefore", format.format({value: _objTemp.toDate, type: format.Type.DATE})]);
		}

		let columns = [
			{name: "internalid", label: "1.id"},
			{name: "name", label: "2.name"},
			{name: "custrecord_scv_elct_fr_dte", label: "3.fr_date"},
			{name: "custrecord_scv_elct_to_dte", label: "4.to_date"},
			{name: "custrecord_scv_elct_sub", label: "5.subsidiary"},
			{name: "custrecord_scv_elct_currency", label: "6.currency"},
			{name: "custrecord_scv_elct_vendor", label: "7.vendor"},
		].map(_objColumn => search.createColumn(_objColumn));

		let arrResult = search.create({type: TYPE, filters: filters, columns: columns}).run().getRange({start: 0, end: MAX_OVERLAP_SHOW});

		return arrResult.map(_objSearch =>{
			let name = _objSearch.getValue(columns[1]);
			let frDate = _objSearch.getValue(columns[2]);
			let toDate = _objSearch.getValue(columns[3]);
			let subsidiary = _objSearch.getText(columns[4]);
			let currency = _objSearch.getText(columns[5]);
			let vendor = _objSearch.getText(columns[6]);

			return `Date range overlaps with template ${name} (${frDate} - ${toDate}) for Subsidiary ${subsidiary}, Currency ${currency}, Vendor ${vendor || "(empty)"}.`;
		}).join("<br/>");
	}

    return {
		TYPE,
		Records,
		getMessageR3,
		getMessageR4,
    };
});
