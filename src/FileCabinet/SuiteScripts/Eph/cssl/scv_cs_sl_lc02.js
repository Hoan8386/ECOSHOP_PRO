/**
 * Nội dung: LC02 - Landed Cost Allocation
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file. FDD LC02 - Landed Cost Allocation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b)
 *  26 Nov 2026         Huy Pham                FDD Request No.6 - No.9: chuyển 2 tab sang DevExtreme DataGrid (filter theo cột, Export Excel, Mark All/Unmark All theo data sau filter), bỏ cột Allocated Amount tab Landed Cost Document
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define([
],
	(
	) => {
		const DxId = {
			LC_DOC: "custpage_dx_lcdoc",
			IR: "custpage_dx_ir",
		}

		const PREFIX_COL_COST_CATE = "custpage_col_lc_";
		const LABEL_IR = "Item Receipt Document";
		const COLOR_MISSING_RATE = "#FFD9D9";
		const MSG_MISSING_RATE = "There are missing Import Duty Rate or SST Rate, please recheck data";

		const Stores = {
			//Kết quả của lần bấm Allocation gần nhất: {arrIRLine, isMissingRate, signature, subsidiary}
			allocation: null,
			//Tab 1: toàn bộ data sau Search
			arrLCDoc: [],
		}

		const pageInit = (scriptContext) => {
			onReadyGrid(() =>{
				initGridLCDoc();
				initGridItemReceipt();
			});
		}

		/**
		 * DataGrid được render tại document ready (scv_dx_init.js) => chờ grid sẵn sàng rồi mới set option
		 */
		const onReadyGrid = (_callback) =>{
			let isReady = typeof _scvDx != "undefined" && Object.values(DxId).every(_dxId => !!_scvDx.dx[_dxId]);
			if(!isReady){
				setTimeout(() => onReadyGrid(_callback), 100);
				return;
			}

			_callback();
		}

		const getGrid = (_dxId) => _scvDx.getInstanceDx(_dxId);

		const getToolbarButton = (_text, _onClick, _type = "normal") =>({
			location: "before",
			widget: "dxButton",
			options: {text: _text, type: _type, onClick: _onClick},
		});

		/**
		 * Tab 1: thêm nút Mark All/Unmark All/Allocation vào toolbar (header filter, search, export Excel: mặc định của grid)
		 */
		const initGridLCDoc = () =>{
			let toolbar = _scvDx.getOption(DxId.LC_DOC, "toolbar") || {};

			_scvDx.setOption(DxId.LC_DOC, "toolbar", {
				...toolbar,
				items: [
					getToolbarButton("Mark All", () => markAll(true)),
					getToolbarButton("Unmark All", () => markAll(false)),
					getToolbarButton("Allocation", runAllocation, "default"),
					...(toolbar.items || []),
				]
			});

			_scvDx.setOption(DxId.LC_DOC, "onRowDblClick", (_event) =>{
				if(_event.rowType == "data") openTransaction(_event.data.id);
			});
		}

		const initGridItemReceipt = () =>{
			_scvDx.setOption(DxId.IR, "onRowDblClick", (_event) =>{
				if(_event.rowType == "data") openTransaction(_event.data.id);
			});

			_scvDx.setOption(DxId.IR, "onExporting", exportItemReceipt);
		}

		const openTransaction = (_id) =>{
			if(!_id) return;

			window.open("/app/accounting/transactions/transaction.nl?id=" + _id, "_blank");
		}

		/**
		 * ShowTab: hàm nội bộ của NetSuite (không có trong API chính thức) => gọi có điều kiện
		 */
		const showTab = (_tabId) =>{
			try{
				if(typeof ShowTab == "function"){
					ShowTab(_tabId, false);
				}
				else{
					document.getElementById(_tabId + "txt")?.click();
				}
			}
			catch(err){
				console.warn("showTab", err);
			}
		}

		/**
		 * Tab 2: chỉ hiển thị cột Allocated Amount (và tổng theo Container No) của các Cost Category được chọn tại Tab 1
		 */
		const showColumnCostCate = (_arrCostCate = []) =>{
			let grid = getGrid(DxId.IR);

			let arrDataField = _arrCostCate.map(_costCate => PREFIX_COL_COST_CATE + _costCate);
			let arrColCostCate = (_scvDx.getColumns(DxId.IR) ?? []).filter(_objCol => (_objCol.dataField ?? "").indexOf(PREFIX_COL_COST_CATE) == 0);

			grid.beginUpdate();

			arrColCostCate.forEach(_objCol => {
				grid.columnOption(_objCol.dataField, "visible", arrDataField.includes(_objCol.dataField));
			});

			grid.option("summary.groupItems", arrColCostCate.filter(_objCol => arrDataField.includes(_objCol.dataField)).map(_objCol => ({
				column: _objCol.dataField,
				summaryType: "sum",
				valueFormat: _objCol.format,
				displayFormat: "{0}",
				alignByColumn: true,
			})));

			grid.endUpdate();
		}

		const roundNumber = (_number) =>{
			return Math.round((_number * 1 || 0) * 100) / 100;
		}

		const toNumber = (_value) =>{
			if(_value === undefined || _value === null || _value === "") return null;

			return isNaN(_value * 1) ? null : _value * 1;
		}

		const formatPercent = (_rate) =>{
			if(_rate === null || _rate === undefined || _rate === "") return "";

			return (Math.round(_rate * 1000000) / 10000) + "%";
		}

		const searchResult = async () => {
			let isValid = _scvForm.validateFieldMandatory([
				"custpage_subsidiary", "custpage_fromdate", "custpage_todate"
			]);
			if(!isValid) return;

			let params = _scvForm.getParameter();

			showTab("tab_lcdoc");

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsyncMultiFetchSSPage(_scvForm.serviceScript.url, [
				{action: "getDataSource", params: {...params}}
			], function (_res){
				_scvForm.showLoadingDialog(false);

				let arrResRaw = _scvForm.getResultActionPage(_res.filter(e => !!e.data), "getDataSource");

				Stores.arrLCDoc = handleDataLCDoc(arrResRaw);

				//Data mới => bỏ filter, line chọn của lần Search trước
				let grid = getGrid(DxId.LC_DOC);
				grid.clearFilter();
				grid.clearSelection();

				_scvDx.setDataSource(DxId.LC_DOC, Stores.arrLCDoc, "key");

				clearAllocation();
			});
		}

		const handleDataLCDoc = (_arrResRaw) =>{
			return _arrResRaw.map(_objRes => ({
				custpage_col_tranid: _objRes._2_number,
				custpage_col_trandate: _objRes._3_date,
				custpage_col_vendor: _objRes._4_vendor,
				custpage_col_currency: _objRes._5_currency_display,
				custpage_col_exchangerate: toNumber(_objRes._6_exchangerate),
				custpage_col_cont_no: _objRes._7_cont_no_display,
				custpage_col_memo: _objRes._8_memo,
				custpage_col_cost_cate: _objRes._9_cost_cate_display,
				custpage_col_allo_method: _objRes._10_allo_method_display,
				custpage_col_fxamt: toNumber(_objRes._11_fxamt),
				custpage_col_amt: toNumber(_objRes._12_amt),

				key: _scvForm.uuidv4(),
				id: _objRes._1_id,
				vendor: _objRes._4_vendor,
				cont_no: _objRes._7_cont_no,
				cost_cate: _objRes._9_cost_cate,
				allo_method: _objRes._10_allo_method,
				allo_method_display: _objRes._10_allo_method_display,
				amt: _objRes._12_amt,
			}));
		}

		/**
		 * Lấy trên toàn bộ data Tab 1, gồm cả line đã chọn nhưng đang bị ẩn do filter
		 */
		const getDataSelected = () =>{
			let setKeySelected = new Set(getGrid(DxId.LC_DOC).getSelectedRowKeys());

			return Stores.arrLCDoc.filter(_objRes => setKeySelected.has(_objRes.key));
		}

		const getSignatureSelected = (_arrSelected) =>{
			return _arrSelected.map(_objRes => _objRes.key).sort().join("|");
		}

		/**
		 * Lọc _arrData theo filter đang áp dụng trên grid (search panel, header filter, filter row), không phân trang
		 */
		const getDataFiltered = (_grid, _arrData) =>{
			let filter = _grid.getCombinedFilter(true);

			return !filter ? [..._arrData] : DevExpress.data.query(_arrData).filter(filter).toArray();
		}

		/**
		 * Mark All/Unmark All theo data sau khi lọc (tất cả các trang)
		 * Line nằm ngoài filter giữ nguyên trạng thái chọn
		 */
		const markAll = (_isMark) =>{
			let grid = getGrid(DxId.LC_DOC);

			let arrKey = getDataFiltered(grid, Stores.arrLCDoc).map(_objRes => _objRes.key);
			if(arrKey.length == 0) return;

			if(_isMark){
				grid.selectRows(arrKey, true);
			}
			else{
				grid.deselectRows(arrKey);
			}
		}

		const runAllocation = async () =>{
			let arrSelected = getDataSelected();
			if(arrSelected.length == 0){
				_scvForm.showMsgError("Must select at least one line Landed Cost Document before allocation");
				return;
			}

			let params = _scvForm.getParameter();

			let arrLCDoc = arrSelected.map(_objRes => ({
				key: _objRes.key,
				id: _objRes.id,
				cont_no: _objRes.cont_no,
				cost_cate: _objRes.cost_cate,
				allo_method: _objRes.allo_method,
				allo_method_display: _objRes.allo_method_display,
				amt: _objRes.amt,
			}));

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsync(_scvForm.serviceScript.url, {
				...params,
				action: "getDataAllocation",
				lcDocs: JSON.stringify(arrLCDoc)
			}, function (_res){
				_scvForm.showLoadingDialog(false);

				let objRes = _res.data;
				if(!objRes.success){
					_scvForm.showMsgError(objRes.msg);
					return;
				}

				setResultAllocation(objRes, arrSelected, params);

				showTab("tab_ir");
			}, function (){
				_scvForm.showLoadingDialog(false);
			});
		}

		const setResultAllocation = (_objRes, _arrSelected, _params) =>{
			//Tab 2
			let arrCostCate = [...new Set(_arrSelected.map(_objData => _objData.cost_cate))];

			showColumnCostCate(arrCostCate);
			_scvDx.setDataSource(DxId.IR, handleDataItemReceipt(_objRes.arrIRLine, arrCostCate), "key");

			jQuery("#custpage_ir_warning_msg").toggle(_objRes.isMissingRate);

			//Result
			let totalLCDoc = _arrSelected.reduce((_total, _objData) => _total + (_objData.amt * 1 || 0), 0);
			let totalIR = 0;
			_objRes.arrIRLine.forEach(_objLine => {
				Object.values(_objLine.allocated || {}).forEach(_amount => {
					totalIR += _amount * 1 || 0;
				});
			});

			_scvForm.currentRecord.setValue({fieldId: "custpage_ttl_lcdoc_amt", value: roundNumber(totalLCDoc)});
			_scvForm.currentRecord.setValue({fieldId: "custpage_ttl_ir_amt", value: roundNumber(totalIR)});

			Stores.allocation = {
				arrIRLine: _objRes.arrIRLine,
				isMissingRate: _objRes.isMissingRate,
				signature: getSignatureSelected(_arrSelected),
				subsidiary: _params.custpage_subsidiary,
			};

			if(_objRes.arrIRLine.length == 0){
				_scvForm.showMsgInfo("No Item Receipt found for Container No of selected lines.");
			}
			else if(_objRes.isMissingRate){
				_scvForm.showMsgError(MSG_MISSING_RATE);
			}
		}

		/**
		 * Grid group theo cột Container No, tổng theo nhóm: summary.groupItems (showColumnCostCate)
		 * Line thiếu rate tô màu qua rowPreparedData (onRowPrepared mặc định của scv_dx_init.js)
		 */
		const handleDataItemReceipt = (_arrIRLine, _arrCostCate) =>{
			return _arrIRLine.map(_objLine => {
				let objRes = {
					key: _scvForm.uuidv4(),
					id: _objLine._1_id,
					is_missing_rate: _objLine.is_missing_rate,
					rowPreparedData: _objLine.is_missing_rate ? {style: {backgroundColor: COLOR_MISSING_RATE}} : null,

					custpage_col_tranid: _objLine._2_number,
					custpage_col_trandate: _objLine._3_date,
					custpage_col_vendor: _objLine._4_vendor,
					custpage_col_currency: _objLine._5_currency_display,
					custpage_col_exchangerate: toNumber(_objLine._6_exchangerate),
					custpage_col_cont_no: _objLine._7_cont_no_display || _objLine._7_cont_no,
					custpage_col_item: _objLine._8_item_display,
					custpage_col_importduty: formatPercent(_objLine.importduty),
					custpage_col_sst: formatPercent(_objLine.sst),
					custpage_col_memo: _objLine._9_memo,
					custpage_col_quantity: toNumber(_objLine._10_qty),
					custpage_col_ttl_cbm: toNumber(_objLine._11_ttl_cbm),
					custpage_col_fxamt: toNumber(_objLine._12_fxamt),
					custpage_col_amt: toNumber(_objLine._13_amt),
				};

				_arrCostCate.forEach(_costCate => {
					objRes[PREFIX_COL_COST_CATE + _costCate] = toNumber(_objLine.allocated?.[_costCate]);
				});

				return objRes;
			});
		}

		const clearAllocation = () =>{
			Stores.allocation = null;

			showColumnCostCate([]);
			_scvDx.setDataSource(DxId.IR, [], "key");

			jQuery("#custpage_ir_warning_msg").hide();

			_scvForm.currentRecord.setValue({fieldId: "custpage_ttl_lcdoc_amt", value: ""});
			_scvForm.currentRecord.setValue({fieldId: "custpage_ttl_ir_amt", value: ""});
		}

		/**
		 * Export mặc định của DataGrid (giữ group Container No, tổng nhóm, các dòng sau filter), bổ sung tô màu line thiếu rate giống grid
		 */
		const exportItemReceipt = (_event) =>{
			let workbook = new ExcelJS.Workbook();
			let worksheet = workbook.addWorksheet(LABEL_IR);

			DevExpress.excelExporter.exportDataGrid({
				component: _event.component,
				worksheet: worksheet,
				autoFilterEnabled: true,
				customizeCell: ({gridCell, excelCell}) =>{
					if(gridCell.rowType == "data" && gridCell.data?.is_missing_rate){
						excelCell.fill = {type: "pattern", pattern: "solid", fgColor: {argb: "FF" + COLOR_MISSING_RATE.replace("#", "")}};
					}
				}
			}).then(() => _scvExcelJS.saveWorkbook(workbook, LABEL_IR + ".xlsx"));

			_event.cancel = true;
		}

		const openStatusQueue =(_urlPopup, _width, _height, _title) =>{
			nlExtOpenWindow(_urlPopup, 'popupStatusQueue', _width, _height, this, true, _title);
		}

		/**
		 * Chỉ tạo Queue Job, Map/Reduce sẽ tính lại phân bổ theo các line được chọn và ghi dữ liệu
		 */
		const submitResult = async () => {
			let objAllocation = Stores.allocation;
			if(!objAllocation){
				_scvForm.showMsgError("Please run Allocation before submit.");
				return;
			}

			if(objAllocation.isMissingRate){
				_scvForm.showMsgError(MSG_MISSING_RATE);
				return;
			}

			let arrSelected = getDataSelected();

			if(objAllocation.signature != getSignatureSelected(arrSelected)){
				_scvForm.showMsgError("Selected lines of Landed Cost Document have been changed, please run Allocation again.");
				return;
			}

			let countItemReceipt = new Set(objAllocation.arrIRLine
				.filter(_objLine => Object.keys(_objLine.allocated || {}).length > 0)
				.map(_objLine => _objLine._1_id)
			).size;
			if(countItemReceipt == 0){
				_scvForm.showMsgInfo("There is no Allocated Amount to submit.");
				return;
			}

			if(!confirm(`Submit Landed Cost Allocation to ${countItemReceipt} Item Receipt(s)?`)) return;

			let arrLCDoc = arrSelected.map(_objRes => ({
				id: _objRes.id,
				cont_no: _objRes.cont_no,
				cost_cate: _objRes.cost_cate,
				allo_method: _objRes.allo_method,
				vendor: _objRes.vendor,
			}));

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsync(_scvForm.serviceScript.url, {
				action: "submitResult",
				custpage_subsidiary: objAllocation.subsidiary,
				lcDocs: JSON.stringify(arrLCDoc)
			}, function (_res){
				_scvForm.showLoadingDialog(false);

				let objRes = _res.data;
				if(!objRes.success){
					_scvForm.showMsgError(objRes.msg);
					return;
				}

				//Tránh submit lặp lại cùng 1 kết quả
				Stores.allocation = null;

				_scvForm.showMsgInfo("Queue Job has been created, please check status in Queue Job.");

				openStatusQueue(objRes.popup.url, objRes.popup.width, objRes.popup.height, objRes.popup.title);
			}, function (){
				_scvForm.showLoadingDialog(false);
			});
		}

		return {
			pageInit,
			searchResult,
			submitResult,
			openStatusQueue,
		};

	});
