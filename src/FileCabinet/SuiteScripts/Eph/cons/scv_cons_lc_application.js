/**
 * Nội dung: 
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file
 */
define(['N/record'],
(record) => {
	const TYPE = "customrecord_scv_lc_application";

	const Records = {};

	/**
	 * @param {Object} _objData : key là field id của record
	 * @returns internalid
	 */
	const createRecord = (_objData = {}) =>{
		let curRec = record.create({type: TYPE, isDynamic: true});

		Object.keys(_objData).forEach(_fieldId => {
			curRec.setValue(_fieldId, _objData[_fieldId]);
		});

		return curRec.save({enableSourcing: false, ignoreMandatoryFields: true});
	}

    return {
		TYPE,
		Records,
		createRecord,
    };
});
