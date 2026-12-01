/**
 * =======================================================================================
 *  Date                Author                  Description
 *  07 Jan 2025         Phu Pham                Move code lấy thông tin mã số thuế từ Aeon Delight from ms. Thắm (https://app.clickup.com/t/86cxjwq50)
 *  30 Nov 2026         Hoan Nguyen             saveRecord: alert khi trùng Tax Number / TIN from mrs.Quỳnh (https://app.clickup.com/t/3773072/14yhnhmjkjv)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['../cons/scv_cons_search_info_mst.js' , '../common/scv_common_vendor.js'],

function(constSearchTaxNo,commonVendor) {
    
    /**
     * Function to be executed after page is initialized.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.currentRecord - Current form record
     * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
     *
     * @since 2015.2
     */
    function pageInit(scriptContext) {
        // constSearchTaxNo.updateFieldsToUpper();
        commonVendor.pageInit_SetPageMode(scriptContext);
    }

    /**
     * Function to be executed when field is changed.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.currentRecord - Current form record
     * @param {string} scriptContext.sublistId - Sublist name
     * @param {string} scriptContext.fieldId - Field name
     * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
     * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
     *
     * @since 2015.2
     */
    function fieldChanged(scriptContext) {
        // constSearchTaxNo.searchInfoTaxNumber(scriptContext, true);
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
         return commonVendor.saveRecord_CheckDuplicateTaxNumberTIN(scriptContext);
    }

    return {
        pageInit: pageInit,
        fieldChanged: fieldChanged,
        // postSourcing: postSourcing,
        saveRecord: saveRecord
    };
    
});
