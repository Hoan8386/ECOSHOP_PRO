/**
 * Nội dung: LC01 - Estimated Landed Cost (chạy thủ công Map/Reduce LC01 theo Container No)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Estimated Landed Cost chạy schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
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
			CONT: "custpage_dx_cont",
			EST_LC: "custpage_dx_est_lc",
		}

		const Stores = {
			//Kết quả Search: mỗi phần tử là 1 Container No
			arrCont: [],
			//Subsidiary của lần Search gần nhất, dùng khi Calculate/Submit
			subsidiary: "",
		}

		const pageInit = (scriptContext) => {
			onReadyGrid(() =>{
				initGridContainer();
				initGridEstLC();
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
		 * Tab Container: thêm nút Mark All/Unmark All/Calculate vào toolbar (header filter, search, export Excel: mặc định của grid)
		 */
		const initGridContainer = () =>{
			let toolbar = _scvDx.getOption(DxId.CONT, "toolbar") || {};

			_scvDx.setOption(DxId.CONT, "toolbar", {
				...toolbar,
				items: [
					getToolbarButton("Mark All", () => markAll(true)),
					getToolbarButton("Unmark All", () => markAll(false)),
					getToolbarButton("Calculate", runCalculate, "default"),
					...(toolbar.items || []),
				]
			});
		}

		const initGridEstLC = () =>{
			_scvDx.setOption(DxId.EST_LC, "onRowDblClick", (_event) =>{
				if(_event.rowType == "data") openTransaction(_event.data.item_receipt);
			});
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

		const toNumber = (_value) =>{
			if(_value === undefined || _value === null || _value === "") return null;

			return isNaN(_value * 1) ? null : _value * 1;
		}

		const searchResult = async () => {
			let isValid = _scvForm.validateFieldMandatory([
				"custpage_subsidiary"
			]);
			if(!isValid) return;

			let params = _scvForm.getParameter();

			showTab("tab_cont");

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsyncMultiFetchSSPage(_scvForm.serviceScript.url, [
				{action: "getDataSource", params: {...params}}
			], function (_res){
				_scvForm.showLoadingDialog(false);

				let arrResRaw = _scvForm.getResultActionPage(_res.filter(e => !!e.data), "getDataSource");

				Stores.arrCont = handleDataContainer(arrResRaw);
				Stores.subsidiary = params.custpage_subsidiary;

				//Data mới => bỏ filter, line chọn của lần Search trước
				let grid = getGrid(DxId.CONT);
				grid.clearFilter();
				grid.clearSelection();

				_scvDx.setDataSource(DxId.CONT, Stores.arrCont, "key");

				_scvDx.setDataSource(DxId.EST_LC, [], "key");
			});
		}

		/**
		 * SS00 (LC01.6) cấp header IR, sort Date Created ASC => group theo Container No, thông tin match template lấy theo IR đầu tiên
		 */
		const handleDataContainer = (_arrResRaw) =>{
			let objCont = {};

			_arrResRaw.forEach(_objRes => {
				let contNo = _objRes._2_cont_no;
				if(!contNo) return;

				if(!objCont[contNo]){
					objCont[contNo] = {
						key: contNo,
						cont_no: contNo,
						arrTranId: [],

						custpage_col_cont_no: _objRes._2_cont_no_display || contNo,
						custpage_col_subsidiary: _objRes._6_subsidiary_display,
						custpage_col_shipping_vendor: _objRes._8_shipping_vendor_display,
						custpage_col_trandate: _objRes._5_date,
						custpage_col_currency: _objRes._9_currency_display,
						custpage_col_location: _objRes._10_location_display,
					};
				}

				if(!objCont[contNo].arrTranId.includes(_objRes.tranid)){
					objCont[contNo].arrTranId.push(_objRes.tranid);
				}
			});

			return Object.values(objCont).map(_objCont => ({
				..._objCont,
				custpage_col_count_ir: _objCont.arrTranId.length,
				custpage_col_ir: _objCont.arrTranId.join(", "),
			}));
		}

		/**
		 * Lấy trên toàn bộ data, gồm cả line đã chọn nhưng đang bị ẩn do filter
		 */
		const getDataSelected = () =>{
			let setKeySelected = new Set(getGrid(DxId.CONT).getSelectedRowKeys());

			return Stores.arrCont.filter(_objCont => setKeySelected.has(_objCont.key));
		}

		/**
		 * Lọc _arrData theo filter đang áp dụng trên grid (search panel, header filter, filter row), không phân trang
		 */
		const getDataFiltered = (_grid, _arrData) =>{
			let filter = _grid.getCombinedFilter(true);

			return !filter ? [..._arrData] : DevExpress.data.query(_arrData).filter(filter).toArray();
		}

		/**
		 * Mark All/Unmark All theo data sau khi lọc (tất cả các trang), line nằm ngoài filter giữ nguyên trạng thái chọn
		 */
		const markAll = (_isMark) =>{
			let grid = getGrid(DxId.CONT);

			let arrKey = getDataFiltered(grid, Stores.arrCont).map(_objCont => _objCont.key);
			if(arrKey.length == 0) return;

			if(_isMark){
				grid.selectRows(arrKey, true);
			}
			else{
				grid.deselectRows(arrKey);
			}
		}

		/**
		 * Tính thử theo từng Container được chọn (mỗi Container 1 request), không ghi dữ liệu
		 */
		const runCalculate = async () =>{
			let arrSelected = getDataSelected();
			if(arrSelected.length == 0){
				_scvForm.showMsgError("Must select at least one Container No before calculate.");
				return;
			}

			let arrReqAction = arrSelected.map(_objCont => ({
				action: "getDataCalc",
				params: {
					custpage_subsidiary: Stores.subsidiary,
					custpage_cont_no: _objCont.cont_no,
				}
			}));

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsyncMultiFetchSSPage(_scvForm.serviceScript.url, arrReqAction, function (_res){
				_scvForm.showLoadingDialog(false);

				let arrResRaw = _scvForm.getResultActionPage(_res.filter(e => !!e.data), "getDataCalc");

				_scvDx.setDataSource(DxId.EST_LC, handleDataEstLC(arrResRaw), "key");

				showTab("tab_est_lc");

				let arrMsg = _res.filter(e => !!e.data?.msg).map(e => {
					let objCont = Stores.arrCont.find(_objCont => _objCont.cont_no == e.data.cont_no);

					return (objCont?.custpage_col_cont_no || e.data.cont_no) + ": " + e.data.msg;
				});
				if(arrMsg.length > 0){
					_scvForm.showMsgError(arrMsg.join("<br>"));
				}
			});
		}

		const handleDataEstLC = (_arrResRaw) =>{
			return _arrResRaw.map(_objRes => ({
				key: _scvForm.uuidv4(),
				item_receipt: _objRes.item_receipt,

				custpage_col_cont_no: _objRes.cont_no_display,
				custpage_col_tranid: _objRes.tranid,
				custpage_col_line: toNumber(_objRes.line),
				custpage_col_item: _objRes.item_display,
				custpage_col_cost_cate: _objRes.cost_cate_display,
				custpage_col_amount: toNumber(_objRes.amount),
				custpage_col_exchangerate: toNumber(_objRes.exchangerate),
				custpage_col_amount_base: toNumber(_objRes.amount_base),
				custpage_col_action: _objRes.action,
				custpage_col_template: _objRes.template_display,
				custpage_col_note: _objRes.note,
			}));
		}

		const openStatusQueue =(_urlPopup, _width, _height, _title) =>{
			nlExtOpenWindow(_urlPopup, 'popupStatusQueue', _width, _height, this, true, _title);
		}

		/**
		 * Chỉ tạo Queue Job, Map/Reduce LC01 (deploy manual) tính lại & ghi dữ liệu cho các Container được chọn
		 */
		const submitResult = async () => {
			let arrSelected = getDataSelected();
			if(arrSelected.length == 0){
				_scvForm.showMsgError("Must select at least one Container No.");
				return;
			}

			if(!confirm(`Submit Estimated Landed Cost for ${arrSelected.length} Container(s)?`)) return;

			_scvForm.showLoadingDialog(true);

			_scvForm.ajax.postAsync(_scvForm.serviceScript.url, {
				action: "submitResult",
				custpage_subsidiary: Stores.subsidiary,
				custpage_cont_no: arrSelected.map(_objCont => _objCont.cont_no).join(","),
			}, function (_res){
				_scvForm.showLoadingDialog(false);

				let objRes = _res.data;
				if(!objRes.success){
					_scvForm.showMsgError(objRes.msg);
					return;
				}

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
