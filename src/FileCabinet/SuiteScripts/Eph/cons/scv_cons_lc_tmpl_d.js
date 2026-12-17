/**
 * Nội dung: Estimated Landed Cost Template Detail (customrecord_scv_elct_d)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC05 v4 - Estimated Landed Cost Template Validation (R1, R2), from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjypb)
 */
define(['N/search',
	'../lib/scv_lib_function.js',
	'../cons/scv_cons_by_amt_unitprice.js',
],
(search,
	lbf,
	constByAmtUnitPrice
) => {
	const TYPE = "customrecord_scv_elct_d";

	const Records = {};

	/**
	 * R2: Amount / Unit Price theo Calculation Type
	 * @returns {String} thông báo lỗi, rỗng nếu hợp lệ
	 */
	const getMessageR2 = (_objLine) =>{
		let isEmptyAmt = !lbf.isContainValue(_objLine.amount);
		let isEmptyRate = !lbf.isContainValue(_objLine.rate);

		if(_objLine.calType == constByAmtUnitPrice.Records.Amount.ID){
			if(isEmptyAmt || _objLine.amount * 1 <= 0 || !isEmptyRate){
				return "Calculation Type = amount: Amount must be greater than 0 and Unit Price must be empty.";
			}
		}else if(_objLine.calType == constByAmtUnitPrice.Records.UnitPrice.ID){
			if(isEmptyRate || _objLine.rate * 1 <= 0 || !isEmptyAmt){
				return "Calculation Type = unitprice: Unit Price must be greater than 0 and Amount must be empty.";
			}
		}else if(_objLine.calType == constByAmtUnitPrice.Records.Apply.ID){
			if(!isEmptyAmt || !isEmptyRate){
				return "Calculation Type = apply: Amount and Unit Price must be empty.";
			}
		}
		return "";
	}

	/**
	 * R1: key Cost Category + Location (Location trống là 1 giá trị riêng)
	 */
	const getKeyR1 = (_costCate, _loc) => `${_costCate || ""}_${_loc || ""}`;

	const getMessageR1 = (_costCateText, _locText) => `Cost Category ${_costCateText || ""} and Location ${_locText || "(empty)"} already exist in this template.`;

	/**
	 * R1 - SS02: dòng detail khác cùng template trùng Cost Category + Location (Location trống tìm dòng Location trống)
	 */
	const isDuplicateR1 = (_objDetail) =>{
		if(!_objDetail.temp) return false;

		let filters = [
			["custrecord_scv_elct_temp_d", "anyof", _objDetail.temp],
			"AND", ["isinactive", "is", "F"],
			"AND", ["custrecord_scv_elct_cost_cate_d", "anyof", _objDetail.costCate || "@NONE@"],
			"AND", ["custrecord_scv_elct_loc_d", "anyof", _objDetail.loc || "@NONE@"],
		];
		if(!!_objDetail.id){
			filters.push("AND", ["internalid", "noneof", _objDetail.id]);
		}

		return search.create({type: TYPE, filters: filters, columns: ["internalid"]}).run().getRange({start: 0, end: 1}).length > 0;
	}

    return {
		TYPE,
		Records,
		getMessageR2,
		getKeyR1,
		getMessageR1,
		isDuplicateR1,
    };
});
