sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/ui/model/Sorter",
  "sap/ui/dom/includeScript",
  "sap/m/MessageToast", 
  "sap/ui/core/Fragment"
], function (Controller, JSONModel, Sorter, includeScript, MessageToast , Fragment) {
  "use strict";

  // Chart.js apenas para os micro-grÃ¡ficos da tabela
  includeScript("https://cdn.jsdelivr.net/npm/chart.js");

  return Controller.extend("ztelaunica.controller.View1", {
    onInit: function () {
      // alternÃ¢ncia do header
      this.getView().setModel(new JSONModel({ headerMode: "charts", showAlerts: false }), "ui");

      this.getView().setModel(new JSONModel({
        messages: [],
        results: []
      }), "chat");

      this._jouleKB = [
        {
          pattern: /cerveja|cervejas|copa|clima|quente|demanda|ruptura|final de semana|fim de semana/i,
          delay: 5000,
          thinkingText: "Analisando estoque, vendas historicas, clima, calendario de eventos e pedidos em transito...",
          reply: "Analisei o estoque atual, o historico de vendas, a previsao de demanda, os recebimentos previstos, o calendario de eventos e a previsao do tempo para o proximo final de semana.\n\nO cenario indica alta probabilidade de aumento na venda de cervejas, principalmente nas regioes Sudeste e Centro-Oeste. A combinacao de jogo da Copa, temperatura prevista acima de 30 graus e historico de consumo em eventos esportivos deve elevar a demanda entre 18% e 27% versus um final de semana comum.\n\nIdentifiquei risco de ruptura em 14 lojas. Os casos mais criticos sao:\n\n- Loja 1023 - Sao Paulo: estoque cobre 1,2 dia, demanda prevista de 2,8 dias.\n- Loja 1187 - Campinas: risco alto para cervejas long neck e latas premium.\n- Loja 1304 - Rio de Janeiro: estoque abaixo do minimo para SKUs de maior giro.\n- Loja 1442 - Goiania: impacto adicional por previsao de temperatura de 34 graus.\n\nMinha recomendacao e antecipar reposicao ate sexta-feira, priorizando os SKUs de maior giro e as lojas com maior exposicao a clima quente e evento esportivo. Com essa reposicao, o risco estimado de perda de venda cai de R$ 186 mil para aproximadamente R$ 42 mil.",
          results: [
            {
              group: "Explicacao",
              title: "Analisar",
              subtitle: "os indicadores que explicam o risco de ruptura.",
              action: "showBeerAnalysis",
              buttonText: "Ir para analise"
            }
          ]
        },
        {
          pattern: /(?:MR\d+|mr\d+|material|matiera).*?(?:R103|r103|loja|store)|(?:R103|r103|loja|store).*?(?:MR\d+|mr\d+|material|matiera)|(?:estoque|estou|stock).*?(?:R103|r103|loja|store)/i,
          reply: "",
          results: [
            {
              group: "Estoque",
              title: "Material Stock Details",
              subtitle: "Material: MR311220 | Store: R103",
              label1: "Base Unit",
              value1: "EA",
              label2: "Safety Stock Quantity",
              value2: "0",
              label3: "Reorder Threshold Quantity",
              value3: "0",
              label4: "Maximum Stock Quantity",
              value4: "0",
              label5: "Default Storage Location for External Procurement",
              value5: "R10A"
            }
          ]
        },        {
          pattern: /pedido|proposta|ordem|purchase|order/i,
          reply: "Encontrei uma proposta de pedido pronta para revisao. Confira os itens sugeridos antes de continuar.",
          results: [
            { group: "Proposta", title: "Abrir proposta de pedido", subtitle: "Revisar quantidades e itens sugeridos", detail: "Navega para a tela de pedido", route: "RouteView2" }
          ]
        },
        {
          pattern: /roma|tomato|tomate|MR313104|material/i,
          reply: "Encontrei detalhes de estoque para o material MR313104 na planta principal. Revise a distribuicao por loja e a quantidade sugerida.",
          results: [
            { group: "Material critico", title: "MR313104 - Roma Tomato", subtitle: "Fornecedor RETAIL LIEFERANT", detail: "Abre detalhe do material", route: "RouteView3", params: { materialId: "MR313104" } }
          ]
        },
        {
          pattern: /fresh|farms|fornecedor/i,
          reply: "Encontrei o fornecedor FRESH FARMS. Posso ajustar a lista para mostrar apenas os materiais relacionados.",
          results: [
            { group: "Fornecedor", title: "Filtrar FRESH FARMS", subtitle: "Mostra materiais do fornecedor", detail: "Aplica filtro na lista", action: "filterVendor", vendor: "FRESH FARMS" }
          ]
        },
        {
          pattern: /alerta|estoque|critico|sem estoque|risco/i,
          reply: "Ha itens com atencao de estoque. O material MR313104 aparece como prioridade para analise.",
          results: [
            { group: "Alerta", title: "MR313104 - Roma Tomato", subtitle: "Baixa disponibilidade nos proximos dias", detail: "Abrir detalhe por loja", route: "RouteView3", params: { materialId: "MR313104" } },
            { group: "Alerta", title: "Ver alertas", subtitle: "Abrir tiles de alertas da tela", detail: "Mostra alertas no topo", action: "showAlerts" }
          ]
        }
      ];

      // materiais (mock)
      const aItems = [
        { id:"BE100104", name:"Cera Puro Malte Lager",          vendor:"BEBIDAS SUL", unit:"CX", orderDays:1, deliveryDate:"23.10.2025", altVendorName:"Distribuidora RS4400", replDate:"> 23.10.2025", proposedQty:120, availabilityPct:65, stock:[20,18,15,12,10,8,5,4,3,2,1,0,0,0,0,0,0,0,0,0,0] },
        { id:"BE100106", name:"Cerve Zero Alcohol",         vendor:"BEBIDAS SUL", unit:"CX", orderDays:2, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:80, availabilityPct:45, stock:[18,16,14,12,10,8,7,6,5,4,3,2,1,1,0,0,0,0,0,0,0] },
        { id:"BE100107", name:"Serra Gold Pilsen", vendor:"BEBIDAS SUL", unit:"CX", orderDays:1, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:95, availabilityPct:55, stock:[19,18,18,16,14,12,10,9,7,5,4,3,2,1,1,0,0,0,0,0,0] },
        { id:"BE100108", name:"Aurora Long Neck Premium",        vendor:"BEBIDAS SUL", unit:"CX", orderDays:2, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:140, availabilityPct:65, stock:[20,18,16,15,13,12,10,8,7,6,5,4,3,2,1,1,0,0,0,0,0] },
        { id:"BE100111", name:"Monte Claro IPA",     vendor:"BEBIDAS SUL", unit:"CX", orderDays:2, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:210,availabilityPct:15,  stock:[10,10,10,10,9,8,8,7,7,6,5,5,4,4,3,3,2,2,1,1,0] },
        // Vendedor 2
       { id:"FF100001", name:"Beef Premium",         vendor:"FRESH FARMS",      unit:"EA", orderDays:2, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:11, availabilityPct:70, stock:[21,20,18,16,14,13,12,11,10,9,8,7,7,6,6,5,5,4,3,2,2] },
      { id:"FF100002", name:"Chicken Breast",       vendor:"FRESH FARMS",      unit:"PC", orderDays:2, deliveryDate:"23.10.2025", replDate:"> 23.10.2025", proposedQty:21, availabilityPct:35, stock:[12,12,12,12,11,11,10,10,9,9,8,8,7,7,6,6,5,5,4,4,3] }
];
      var oMaterialsModel = new JSONModel({ items: aItems });
      this.getView().setModel(oMaterialsModel, "materials");
      this.getOwnerComponent().setModel(oMaterialsModel, "materials");

      // filtros
      this.getView().setModel(new JSONModel({
        query:"", shortageDef:"ordered", receiptOpt:"all",
        orderDate:"", abc:"", vendors:["FRESH FARMS"], units:[]
      }), "filter");

      // resumo
      const oSummary = new JSONModel({
        currency:"BRL", contractValue:1200000, consumedValue:450000, balance:0, consumptionPct:0
      });
      this.getView().setModel(oSummary, "summary");
      this._recalcSummary();

      // modelos p/ VizFrame (KPI/PO)
      this.getView().setModel(new JSONModel({
        rows: [
          { Metric:"Score Operacional",                Score:92, POItems:null, PODocs:null },
          { Metric:"Variacao de Entrega",              Score:88, POItems:null, PODocs:null },
          { Metric:"Variacao de Preco",             Score:81, POItems:null, PODocs:null },
          { Metric:"Variacao de Quantidade",          Score:86, POItems:null, PODocs:null },
          { Metric:"Controle de Lote",             Score:79, POItems:null, PODocs:null },
          { Metric:"Score de Confirmacao",               Score:84, POItems:null, PODocs:null },
          { Metric:"Num. de itens do Pedido", Score:null, POItems:200, PODocs:null },
          { Metric:"Num. de itens do Pedi",   Score:null, POItems:null, PODocs:40 }
        ]
      }), "kpi");

      this.getView().setModel(new JSONModel({
        rows: [
          { Week:"Semana Atual",   Items:230 },
          { Week:"Next Semana",   Items:45  },
          { Week:"Next 2 Semana",Items:60  },
          { Week:"Next 3 Semana",Items:80  },
          { Week:"Next 4 Semana",Items:25  }
        ]
      }), "po");

       const DEFAULT_VENDOR = "RETAIL LIEFERANT"; 
      const allVendors = this._onDistinctVendors();
      const initialVendor = allVendors.includes(DEFAULT_VENDOR)
      ? DEFAULT_VENDOR
      : (allVendors[0] || null);

      if (initialVendor) {
        // grava no modelo de filtro
        this.getView().getModel("filter").setProperty("/vendors", [initialVendor]);

        // cria os tokens no MultiInput
        this._applyVendorTokens([initialVendor]);

        // aplica o filtro na tabela (depois do binding estar pronto)
        setTimeout(this.onFilterApply.bind(this), 0);
      }
    },

            /* ===== Joule dialog ===== */
        openJoule: function () {
            var that = this;
            if (!this._pJoule) {
              this._pJoule = sap.ui.core.Fragment.load({
                id: this.getView().getId(),
                name: "ztelaunica.fragments.JouleDialog",
                controller: this
              }).then(function (oDialog) {
                that.getView().addDependent(oDialog);
                // garante classe e tamanho mesmo se tema mudar
                oDialog.addStyleClass("jouleDialog");
                oDialog.setContentWidth("500px");
                oDialog.setContentHeight("760px");
                oDialog.attachAfterClose(function () {
                  that._clearJouleShellFocus();
                });
                return oDialog;
              });
            }
            this._pJoule.then(function (oDialog) {
              oDialog.open();
              setTimeout(function () {
                that._wireJouleDomFallback();
              }, 0);
            });
          },


        onJouleClose: function () {
          var o = this.byId("jouleDialog");
          if (o) { o.close(); }
          this._clearJouleShellFocus();
        },

        _clearJouleShellFocus: function () {
          setTimeout(function () {
            var oActive = document.activeElement;
            if (oActive && oActive.blur) {
              oActive.blur();
            }

            var oJouleButton = this.byId("btnJouleShell");
            var oDom = oJouleButton && oJouleButton.getDomRef && oJouleButton.getDomRef();
            if (oDom && oDom.blur) {
              oDom.blur();
            }

            var oInner = oDom && oDom.querySelector && oDom.querySelector(".sapMBtnInner");
            if (oInner && oInner.blur) {
              oInner.blur();
            }
          }.bind(this), 0);
        },

        onJouleLiveChange: function () {
          var oBtn = this._getJouleControl("btnSend");
          if (oBtn) { oBtn.setEnabled(true); }
        },

        _getJouleControl: function (sId) {
          return this.byId(sId) || sap.ui.getCore().byId(this.getView().createId(sId));
        },

        _wireJouleDomFallback: function () {
          if (this._bJouleDomFallbackReady) { return; }
          var oBtn = this._getJouleControl("btnSend");
          var oInput = this._getJouleControl("inpUserMsg");
          if (!oBtn || !oInput) { return; }

          var that = this;
          oBtn.attachPress(function (oEvent) {
            that.onJouleSend(oEvent);
          });
          oInput.attachSubmit(function (oEvent) {
            that.onJouleSend(oEvent);
          });

          var oBtnDom = oBtn.getDomRef && oBtn.getDomRef();
          if (oBtnDom) {
            oBtnDom.addEventListener("click", function (event) {
              event.preventDefault();
              that.onJouleSend(event);
            });
          }

          var oInputDom = oInput.getDomRef && oInput.getDomRef();
          if (oInputDom) {
            oInputDom.addEventListener("keydown", function (event) {
              if (event.key === "Enter") {
                event.preventDefault();
                that.onJouleSend(event);
              }
            });
          }

          this._bJouleDomFallbackReady = true;
        },

        onJouleSend: function (oEvent) {
          var oInput = this._getJouleControl("inpUserMsg");
          var sText = (oInput && oInput.getValue ? oInput.getValue() : "").trim();
          if (!sText) { return; }

          if (oEvent && oEvent.preventDefault) { oEvent.preventDefault(); }

          var oChat = this.getView().getModel("chat");
          var aMsgs = (oChat.getProperty("/messages") || []).slice();

          aMsgs.push({ role: "user", text: sText });
          oChat.setProperty("/messages", aMsgs);
          oChat.setProperty("/results", []);
          oChat.refresh(true);
          oInput.setValue("");
          var oBtn = this._getJouleControl("btnSend");
          if (oBtn) { oBtn.setEnabled(true); }

          var intent = (this._jouleKB || []).find(function (it) { return it.pattern.test(sText); });

          var that = this;
          if (intent && intent.thinkingText) {
            aMsgs.push({ role: "assistant", text: intent.thinkingText });
            oChat.setProperty("/messages", aMsgs);
            oChat.refresh(true);
          }
          setTimeout(function () {
            if (intent) {
              if (intent.thinkingText) {
                aMsgs = aMsgs.filter(function (msg) { return msg.text !== intent.thinkingText; });
              }
              if (intent.reply) {
                aMsgs.push({ role: "assistant", text: intent.reply });
                oChat.setProperty("/messages", aMsgs);
              }
              oChat.setProperty("/results", intent.results);
              oChat.refresh(true);
            } else {
              aMsgs.push({ role: "assistant", text: "Ainda nao tenho uma resposta gravada para essa pergunta. Para testar, digite: Exibir detalhes de estoque do material MR311220 na loja R103." });
              oChat.setProperty("/messages", aMsgs);
              oChat.refresh(true);
            }
          }, intent && intent.delay ? intent.delay : 250);
        },

        onJouleOpenResult: function (oEvent) {
          var oCtx = oEvent.getSource().getBindingContext("chat");
          var oRes = oCtx && oCtx.getObject();
          if (!oRes) { return; }
          var oDlg = this.byId("jouleDialog");
          if (oDlg) { oDlg.close(); }
          this._clearJouleShellFocus();

          if (oRes.action === "showBeerAnalysis") {
            this.getView().getModel("ui").setProperty("/showAlerts", true);
            MessageToast.show("Analise de ruptura exibida.");
            return;
          }

          if (oRes.action === "filterVendor") {
            this.getView().getModel("filter").setProperty("/vendors", [oRes.vendor]);
            this._applyVendorTokens([oRes.vendor]);
            this.onFilterApply();
            MessageToast.show("Filtro aplicado: " + oRes.vendor);
            return;
          }

          if (oRes.action === "showAlerts") {
            this.getView().getModel("ui").setProperty("/showAlerts", true);
            MessageToast.show("Alertas exibidos.");
            return;
          }

          if (oRes.route === "RouteView3" && oRes.params && oRes.params.materialId) {
            var aItems = this.getView().getModel("materials").getProperty("/items") || [];
            var oItem = aItems.find(function (item) { return item.id === oRes.params.materialId; });
            if (oItem) {
              this.getOwnerComponent().setModel(new JSONModel(Object.assign({}, oItem)), "detail");
            }
          }

          if (oRes.route) {
            this.getOwnerComponent().getRouter().navTo(oRes.route, oRes.params || {});
          }
        },

        openJulieArchitecture: function () {
          if (!this._oJulieArchitectureDialog) {
            this._oJulieArchitectureDialog = new sap.m.Dialog({
              title: "Por tras da Julie",
              contentWidth: "920px",
              contentHeight: "620px",
              stretchOnPhone: true,
              resizable: true,
              draggable: true,
              customHeader: new sap.m.Bar({
                contentLeft: [
                  new sap.m.Button({ icon: "sap-icon://ai", type: "Transparent" })
                ],
                contentMiddle: [
                  new sap.m.Title({ text: "Por tras da Julie", level: "H4" })
                ],
                contentRight: [
                  new sap.m.Button({ icon: "sap-icon://decline", type: "Transparent", press: function () {
                    this._oJulieArchitectureDialog.close();
                  }.bind(this) })
                ]
              }),
              content: [
                new sap.m.VBox({
                  width: "100%",
                  renderType: "Bare",
                  items: [
                    new sap.m.VBox({
                      renderType: "Bare",
                      items: [
                        new sap.m.Text({ text: "Abrindo o capo", wrapping: true }).addStyleClass("julieArchEyebrow"),
                        new sap.m.Title({ text: "O agente parece simples, mas depende de uma estrutura inteira por tras.", level: "H2" }).addStyleClass("julieArchTitle"),
                        new sap.m.Text({
                          text: "Na tela, o usuario faz uma pergunta. Por baixo, a Julie cruza dados estruturados do ERP, previsao de demanda, risco de ruptura, recebimentos previstos, clima e eventos antes de recomendar uma acao.",
                          wrapping: true
                        }).addStyleClass("julieArchLead")
                      ]
                    }).addStyleClass("julieArchHero"),
                    new sap.m.FlexBox({
                      wrap: "Wrap",
                      items: [
                        this._createJulieArchCard("Dados internos", "ERP, estoque por loja e SKU, historico de vendas, recebimentos e pedidos em transito."),
                        this._createJulieArchCard("Inteligencia", "Modelo preditivo de demanda, motor de risco de ruptura e simulacao de cenarios."),
                        this._createJulieArchCard("Dados externos", "Previsao do tempo, calendario esportivo, eventos regionais e sazonalidade."),
                        this._createJulieArchCard("Agente", "Entende a pergunta, escolhe as fontes certas, cruza os sinais e explica a recomendacao.")
                      ]
                    }).addStyleClass("julieArchGrid"),
                    new sap.m.HBox({
                      wrap: "Wrap",
                      items: [
                        new sap.m.Text({ text: "Usuario" }).addStyleClass("julieArchStep"),
                        new sap.m.Text({ text: "Julie" }).addStyleClass("julieArchStep"),
                        new sap.m.Text({ text: "Modelos" }).addStyleClass("julieArchStep"),
                        new sap.m.Text({ text: "ERP" }).addStyleClass("julieArchStep"),
                        new sap.m.Text({ text: "Clima e eventos" }).addStyleClass("julieArchStep")
                      ]
                    }).addStyleClass("julieArchFlow"),
                    new sap.m.Text({
                      text: "A Julie e a interface inteligente. O diferencial competitivo esta na base por tras: dados confiaveis, modelos bem treinados, integracoes e governanca operacional.",
                      wrapping: true
                    }).addStyleClass("julieArchClose")
                  ]
                }).addStyleClass("julieArchDialog")
              ]
            }).addStyleClass("julieArchitectureDialog");
            this.getView().addDependent(this._oJulieArchitectureDialog);
          }
          this._oJulieArchitectureDialog.open();
        },

        _createJulieArchCard: function (sTitle, sText) {
          return new sap.m.VBox({
            renderType: "Bare",
            items: [
              new sap.m.Title({ text: sTitle, level: "H5" }).addStyleClass("julieArchCardTitle"),
              new sap.m.Text({ text: sText, wrapping: true }).addStyleClass("julieArchCardText")
            ]
          }).addStyleClass("julieArchCard");
        },

    onAfterRendering: function () {
      this._configVizFrames();
      this._wireJouleShellNative();
    },

    _wireJouleShellNative: function () {
      var oHtml = this.byId("jouleShellNative");
      var oDom = oHtml && oHtml.getDomRef && oHtml.getDomRef();
      var oButton = oDom && oDom.classList && oDom.classList.contains("sapShellJouleNative")
        ? oDom
        : (oDom && oDom.querySelector && oDom.querySelector(".sapShellJouleNative"));
      if (!oButton || oButton.dataset.jouleReady === "true") { return; }

      oButton.dataset.jouleReady = "true";
      oButton.addEventListener("click", function (oEvent) {
        oEvent.preventDefault();
        oEvent.currentTarget.blur();
        this.openJoule();
      }.bind(this));
    },
    onOpenSupplierAlerts: function (oEvent) {
      var that = this;
      // carrega o fragmento se necessÃ¡rio
      if (!this._pSupplierAlerts) {
        this._pSupplierAlerts = Fragment.load({
          id: this.getView().getId(),
          name: "ztelaunica.fragments.SupplierAlertsPopover",
          controller: this
        }).then(function (oPopover) {
          that.getView().addDependent(oPopover);
          return oPopover;
        });
      }

      this._pSupplierAlerts.then(function (oPopover) {
        // se chamado a partir do botÃ£o, usa o botÃ£o como origem
        var oSource = oEvent && oEvent.getSource ? oEvent.getSource() : that.byId('btnAlertsTitle');
        oPopover.openBy(oSource);
      });
    },

    onAlertTilePress: function (oEvent) {
      // delegate to popover opener, ensure event source is passed
      this.onOpenSupplierAlerts(oEvent);
    },

    onToggleAlerts: function (oEvent) {
      // toggle the ui model flag that controls tiles visibility
      var oUi = this.getView().getModel("ui");
      var b = !!oUi.getProperty("/showAlerts");
      oUi.setProperty("/showAlerts", !b);

      // if opening the tiles we also ensure the popover is closed; if closing, close popover
      if (this._pSupplierAlerts) {
        // try to close if open
        this._pSupplierAlerts.then(function (oPopover) {
          try { oPopover.close(); } catch (e) { /* ignore */ }
        });
      }
    },

    onHeaderModeChange: function (oEvent) {
      const sKey = oEvent.getParameter("key") || oEvent.getSource().getSelectedKey();
      this.getView().getModel("ui").setProperty("/headerMode", sKey);
      if (sKey === "charts") { this._configVizFrames(); }
    },


    _augmentAvailabilityPct: function () {
        const a = this.getView().getModel("materials").getProperty("/items") || [];
        a.forEach(o => {
          const arr = o.stock || [];
          const positiveDays = arr.filter(v => v > 0).length;
          o.availabilityPct = Math.round(positiveDays * 100 / (arr.length || 1));
        });
        this.getView().getModel("materials").refresh(true);
      },

    _configVizFrames: function () {
      const kpi = this.byId("kpiViz");
      if (kpi) {
        kpi.setVizProperties({
          title: {  text: "Performance do Fornecedor", visible: true },
          legend: { visible: false },
          plotArea: {
            background: { color: "#ffffff" },
            dataShape: { primaryAxis: ["bar"], secondaryAxis: ["bar","bar"] },
            gap: { inner: 0.15, outer: 0.05 }
          },
          valueAxis:  { title: { visible: true, text: "Score" },     label: { style: { fontSize: 10 } } },
          valueAxis2: { title: { visible: true, text: "Documentos" }, label: { style: { fontSize: 10 } } },
          categoryAxis: { title: { visible: false }, label: { angle: 65, style: { fontSize: 10 } } }
        });
      }

      const po = this.byId("poViz");
      if (po) {
        po.setVizProperties({
          title: { text: "Calendario de entrega", visible: true},
          legend: { visible: true, position: "top" },
          plotArea: { background: { color: "#ffffff" }, dataPoint: { visible: true, size: 4 } },
          valueAxis: { title: { visible: true, text: "Items" }, label: { style: { fontSize: 10 } } },
          categoryAxis: { title: { visible: false }, label: { angle: 45, style: { fontSize: 10 } } }
        });
      }
    },

    /* ---------- Pedidos ---------- */

    _getSelectedModel: function () {
      let oSelModel = this.getOwnerComponent().getModel("selectedMaterials");
      if (!oSelModel) {
        oSelModel = new JSONModel([]);
        this.getOwnerComponent().setModel(oSelModel, "selectedMaterials");
      }
      return oSelModel;
    },

    onAddSingleToOrder: function (oEvent) {
      const oObj = oEvent.getSource().getParent().getBindingContext("materials").getObject();
      const oSelModel = this._getSelectedModel();
      const a = oSelModel.getData() || [];

      if (!a.some(x => x.id === oObj.id)) {
        a.push({ id: oObj.id, name: oObj.name, unit: oObj.unit, qty: 0, qtyBase: 0 });
        oSelModel.setData(a);
      }

      this.byId("createOrderBtn").setEnabled(true);
      MessageToast.show("Material adicionado ao pedido");
    },

    onCreateOrder: function () {
      const oTable = this.byId("materialsTable");
      const aCtx = (oTable.getSelectedContexts && oTable.getSelectedContexts(true)) || [];
      const aFromSelection = aCtx.map(c => {
        const o = c.getObject();
        return { id: o.id, name: o.name, unit: o.unit, qty: 0, qtyBase: 0 };
      });

      const oSelModel = this._getSelectedModel();
      const aCurrent = oSelModel.getData() || [];

      // merge sem duplicar
      aFromSelection.forEach(n => {
        if (!aCurrent.some(x => x.id === n.id)) { aCurrent.push(n); }
      });
      oSelModel.setData(aCurrent);

      if (!aCurrent.length) {
        MessageToast.show("Selecione ao menos um material.");
        return;
      }

      // navega para a tela de pedido
      this.getOwnerComponent().getRouter().navTo("RouteView2");
    },

    /* ---------- Tabela / filtros ---------- */

    onSortChange: function (oEvent) {
      const sKey  = oEvent.getParameter("selectedItem").getKey();
      const [path, dir] = (sKey||"").split("|");
      const oBind = this.byId("materialsTable").getBinding("items");
      if (!path) { oBind.sort([]); return; }
      oBind.sort([ new Sorter(path, dir==="desc") ]);
    },

    onSearch: function () {},
    onFilterChange: function () {},
        onFilterApply: function () {
        const oBind = this.byId("materialsTable").getBinding("items");
        const f = this.getView().getModel("filter").getData();

        const aFilters = [];

        // texto (id OR name)
        const s = (f.query || "").trim();
        if (s) {
          aFilters.push(new sap.ui.model.Filter({
            filters: [
              new sap.ui.model.Filter("id",   sap.ui.model.FilterOperator.Contains, s),
              new sap.ui.model.Filter("name", sap.ui.model.FilterOperator.Contains, s)
            ],
            and: false
          }));
        }

        // vendors (OR)
        if (Array.isArray(f.vendors) && f.vendors.length) {
          aFilters.push(new sap.ui.model.Filter({
            filters: f.vendors.map(v =>
              new sap.ui.model.Filter("vendor", sap.ui.model.FilterOperator.EQ, v)
            ),
            and: false
          }));
        }

        // units (OR)
        if (Array.isArray(f.units) && f.units.length) {
          aFilters.push(new sap.ui.model.Filter({
            filters: f.units.map(u =>
              new sap.ui.model.Filter("unit", sap.ui.model.FilterOperator.EQ, u)
            ),
            and: false
          }));
        }

        oBind.filter(aFilters, "Application");

        // mantÃ©m seus grÃ¡ficos estÃ¡veis quando alternar
        if (this.getView().getModel("ui").getProperty("/headerMode") === "charts") {
          this._configVizFrames();
        }
      },
    onFilterClear: function () {
      this.getView().getModel("filter").setData({
        query:"", shortageDef:"ordered", receiptOpt:"all",
        orderDate:"", abc:"", vendors:[], units:[]
      });
      this.onFilterApply();
    },


    onSelectionChange: function (oEvent) {
      const b = oEvent.getSource().getSelectedItems().length > 0;
      this.byId("createOrderBtn").setEnabled(b || (this._getSelectedModel().getData() || []).length > 0);
    },

    onItemPress: function () {},

    onTableUpdateFinished: function () {
      const a = this.getView().getModel("materials").getProperty("/items") || [];
      if (!window.Chart) { return; }
      a.forEach(function (o) {
        const c = document.getElementById("chart-"+o.id);
        if (!c || !c.getContext) { return; }
        const ctx = c.getContext("2d");
        // eslint-disable-next-line no-undef
        new Chart(ctx, {
          type:"bar",
          data:{ labels:o.stock.map((_,i)=>i+1), datasets:[{ data:o.stock }] },
          options:{ responsive:true, maintainAspectRatio:false,
            plugins:{ legend:{display:false}, tooltip:{enabled:false} },
            scales:{ x:{display:false}, y:{display:false} } }
        });
      });
    },

    _recalcSummary: function () {
      const m = this.getView().getModel("summary").getData();
      m.balance = Math.max(0, (m.contractValue||0) - (m.consumedValue||0));
      m.consumptionPct = m.contractValue ? Math.round(100*m.consumedValue/m.contractValue) : 0;
      this.getView().getModel("summary").refresh(true);
    },

    // filtro 
    _onDistinctVendors: function () {
  const a = this.getView().getModel("materials").getProperty("/items") || [];
  const set = {};
  a.forEach(o => { if (o.vendor) set[o.vendor] = true; });
  return Object.keys(set).sort();
},

_applyVendorTokens: function (aVendors) {
  const mi = this.byId("inpVendors");
  mi.removeAllTokens();
  (aVendors || []).forEach(v => {
    mi.addToken(new sap.m.Token({ key: v, text: v }));
  });
},

onVendorHelp: function () {
  const that = this;
  const aAll = this._onDistinctVendors();
  const aSel = (this.getView().getModel("filter").getProperty("/vendors") || []).slice();

  if (!this._vendorDlg) {
    this._vendorDlg = new sap.m.SelectDialog({
      title: "Escolher Fornecedores",
      multiSelect: true,
      items: {
        path: "/",
        template: new sap.m.StandardListItem({ title: "{title}" })
      },
      confirm: function (oEvt) {
        const aChosen = oEvt.getParameter("selectedItems").map(i => i.getTitle());
        that.getView().getModel("filter").setProperty("/vendors", aChosen);
        that._applyVendorTokens(aChosen);
      },
      cancel: function () {}
    });
    this.getView().addDependent(this._vendorDlg);
  }

  const oModel = new sap.ui.model.json.JSONModel(aAll.map(v => ({ title: v })));
  this._vendorDlg.setModel(oModel);
  this._vendorDlg.getItems().forEach(function (it) {
    it.setSelected(aSel.indexOf(it.getTitle()) >= 0);
  });
  this._vendorDlg.open();
},

// quando usuÃ¡rio apaga um token manualmente
onVendorTokensUpdate: function (oEvent) {
  var aTokens = oEvent.getSource().getTokens().map(function (t) {
    return t.getKey && t.getKey() ? t.getKey() : t.getText();
  });
  this.getView().getModel("filter").setProperty("/vendors", aTokens);
},

  });
});






