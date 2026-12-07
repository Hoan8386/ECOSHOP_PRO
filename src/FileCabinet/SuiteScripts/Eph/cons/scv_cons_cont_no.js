/**
 * Nội dung:
 * =======================================================================================
 *  Date                Author                  Description
 *  03 Dec 2026         Phu Pham                Init & create file
 */
define(['N/record', 'N/query'],
(record, query) => {
    const TYPE = "customrecord_scv_cont_no";

    const Records = {};

    /**
     * @param {Object} _objData : key là field id của record
     * @returns {number} internalid
     */
    const createRecord = (_objData = {}) => {
        let curRec = record.create({ type: TYPE, isDynamic: true });

        Object.keys(_objData).forEach(_fieldId => {
            curRec.setValue(_fieldId, _objData[_fieldId]);
        });

        return curRec.save({ enableSourcing: false, ignoreMandatoryFields: true });
    }

    const getDataByName = (name) => {
        if(!name) return null;

        let resultSQL = query.runSuiteQL({
            query: `SELECT id, name
                FROM ${TYPE}
                WHERE isinactive = 'F' AND name = ?`,
            params: [name]
        }).asMappedResults();

        return resultSQL[0] || null;
    }

    const getNameContNo = (cont_no) => {
        if(!cont_no) return null;

        let resultSQL = query.runSuiteQL({
            query: `SELECT id, name 
                FROM ${TYPE}
                WHERE id = ?`,
            params: [cont_no]
        }).asMappedResults();

        return resultSQL[0]?.name || null;
    }

    return {
        TYPE,
        Records,
        createRecord,
        getDataByName,
        getNameContNo,
    };
});
