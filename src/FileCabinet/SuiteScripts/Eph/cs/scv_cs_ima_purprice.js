/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  30 Nov 2026         Hoan Nguyen             Init: cảnh báo khi nhập Purchase Price from mrs.Quỳnh(https://app.clickup.com/t/3773072/14yhnhmjjnn)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['../common/scv_common_ima_purprice.js'],

function(commonImaPurPrice) {

    /**
     * Validation function to be executed when field is changed.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.currentRecord - Current form record
     * @param {string} scriptContext.sublistId - Sublist name
     * @param {string} scriptContext.fieldId - Field name
     * @returns {boolean} Return true if field is valid
     *
     * @since 2015.2
     */
    function validateField(scriptContext) {
        return commonImaPurPrice.validateField_PurPriceDecimal(scriptContext);
    }

    /**
     * Validation function to be executed when record is saved.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.currentRecord - Current form record
     * @returns {boolean} Return true if record is valid
     *
     * @since 2015.2
     */
    function saveRecord(scriptContext) {
        return commonImaPurPrice.saveRecord_PurPriceDecimal(scriptContext);
    }

    return {
        validateField: validateField,
        saveRecord: saveRecord
    };

});
