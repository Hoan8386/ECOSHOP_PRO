/**
 *  Date                Author                  Description
 *  2 Dec 2026          Hoan Nguyen			    Chức năng Auto Add Item trên Vendor Bill từ PO from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjmv4)
 */
/**
/**
 * @NApiVersion 2.1
 */
define([
    'N/record',
    'N/format',
    'N/log'
],
(record, format, log) => {

    const ITEM_TYPE_AUTO_ADD = ['Service', 'NonInvtPart'];

    const getObjParams = (newRecord, request) => {
        if (request && request.parameters) return request.parameters;

        let objParams = {};
        let queryString = newRecord.getValue('entryformquerystring');
        if (!queryString) return objParams;
        queryString.replace(/^\?/, '').split('&').forEach(keyValue => {
            let arr = keyValue.split('=');
            objParams[arr[0]] = arr[1];
        });
        return objParams;
    };

    // Bill transform từ PO: bấm nút Bill trên PO hoặc trên ITR đều cùng URL transform=purchord&id=<PO>&memdoc=0
    const isCheckInheritFromPO = (newRecord, request) => {
        let params = getObjParams(newRecord, request);
        return params.transform === 'purchord' && String(params.memdoc) === '0' && !!params.id;
    };

    const getPOId = (newRecord, request) => {
        return  getObjParams(newRecord, request).id;
    };

    const beforeLoad_InheritServiceItemFromPO = (newRecord, request) => {
        if (!isCheckInheritFromPO(newRecord, request)) return false;

        let poId = getPOId(newRecord, request);
        if (!poId) return false;

        let poLines = getPOServiceLines(poId);
        if (!poLines.length) return false;

        // Dòng PO NetSuite đã tự đưa vào Bill (có orderline) -> không add trùng
        let existOrderLines = [];
        let billLineCount = newRecord.getLineCount({ sublistId: 'item' });
        for (let i = 0; i < billLineCount; i++) {
            let orderLine = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'orderline', line: i });
            if (orderLine) existOrderLines.push(String(orderLine));
        }

        let insertAt = billLineCount;
        let addedCount = 0;

        for (let po of poLines) {
            let poLine = po.line;
            if (existOrderLines.includes(String(poLine))) continue;

            try {
                newRecord.insertLine({ sublistId: 'item', line: insertAt });
                const setLine = (fieldId, value) => {
                    if (value === '' || value === null || value === undefined) return;
                    newRecord.setSublistValue({ sublistId: 'item', fieldId: fieldId, line: insertAt, value: value });
                };

                // Mapping PO -> Bill theo FDD
                setLine('item', po.item);
                setLine('units', po.units);
                setLine('quantity', po.quantity);
                setLine('rate', po.rate);
                setLine('amount', po.amount);
                setLine('taxcode', po.taxcode);
                setTaxRate(newRecord, insertAt, po.taxrate1);
                setLine('grossamt', po.grossamt);
                setLine('department', po.department);
                setLine('custcol_4601_witaxapplies', po.custcol_4601_witaxapplies);
                setLine('custcol_scv_lc_cate', po.custcol_scv_lc_cate);
                setLine('custcol_scv_cont_no', po.custcol_scv_cont_no);
                setLine('custcol_scv_origin_line_num', po.custcol_scv_origin_line_num);

                insertAt++;
                addedCount++;
            } catch (e) {
                log.error('scv_common_inherit_itr add line PO #' + poLine, e.name + ': ' + e.message);
                try { newRecord.removeLine({ sublistId: 'item', line: insertAt }); } catch (e2) {}
            }
        }

        return addedCount > 0;
    };

    // Load PO -> lấy các dòng Service / Non Inventory (chưa đóng), đọc đúng các field trong FDD
    const getPOServiceLines = (poId) => {
        let lines = [];

        let poRecord = record.load({
            type: record.Type.PURCHASE_ORDER,
            id: poId
        });

        let lineCount = poRecord.getLineCount({ sublistId: 'item' });
        for (let index = 0; index < lineCount; index++) {
            const getLine = (fieldId) => poRecord.getSublistValue({ sublistId: 'item', fieldId: fieldId, line: index });

            if (!ITEM_TYPE_AUTO_ADD.includes(getLine('itemtype'))) continue;

            let isClosed = getLine('isclosed');
            if (isClosed === true || isClosed === 'T') continue;

            lines.push({
                line: getLine('line'),   // dùng cho check trùng
                item: getLine('item'),
                units: getLine('units'), 
                quantity: getLine('quantity'),
                rate: getLine('rate'),
                amount: getLine('amount'),
                taxcode: getLine('taxcode'),
                taxrate1: getLine('taxrate1'),
                grossamt: getLine('grossamt'),
                department: getLine('department'),
                custcol_4601_witaxapplies: getLine('custcol_4601_witaxapplies'),
                custcol_scv_lc_cate: getLine('custcol_scv_lc_cate'),
                custcol_scv_cont_no: getLine('custcol_scv_cont_no'),
                custcol_scv_origin_line_num: getLine('custcol_scv_origin_line_num')
            });
        }
        // log.error("hoan check",lines)
        return lines;
    };

    const setTaxRate = (newRecord, line, taxrate) => {
        if (taxrate === '' || taxrate === null || taxrate === undefined) return;
        try {
            let text = format.format({ value: taxrate, type: format.Type.PERCENT });
            newRecord.setSublistValue({ sublistId: 'item', fieldId: 'taxrate1', line: line, value: text });
        } catch (e) {
            log.error('scv_common_inherit_itr setTaxRate format % lỗi -> set số', e.name + ': ' + e.message);
            newRecord.setSublistValue({ sublistId: 'item', fieldId: 'taxrate1', line: line, value: taxrate });
        }
    };

    return {
        isCheckInheritFromPO,
        beforeLoad_InheritServiceItemFromPO
    };

});
