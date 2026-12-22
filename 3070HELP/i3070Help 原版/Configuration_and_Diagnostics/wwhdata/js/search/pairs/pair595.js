function FileData_Pairs(x)
{
x.t("detector","timing");
x.t("4260","test");
x.t("4260","calibrate");
x.t("4260","diagnostics");
x.t("timing","detector");
x.t("timing","test");
x.t("card","test");
x.t("test","4260");
x.t("test","calibrates");
x.t("calibrates","timing");
x.t("tests","asru");
x.t("autoadjust","tests");
x.t("asru","card");
x.t("calibrate","detector");
x.t("diagnostics","autoadjust");
}
