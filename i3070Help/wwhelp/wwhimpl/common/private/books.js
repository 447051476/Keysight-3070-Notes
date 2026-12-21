// Copyright (c) 2001-2003 Quadralay Corporation.  All rights reserved.
//

function  WWHBookGroups_Books(ParamTop)
{
  var  BookGrouping1;


  ParamTop.fAddDirectory("Getting_Started", null, null, null, null);
  BookGrouping1 = ParamTop.fAddGrouping("Test Development", null, null, null);
    BookGrouping1.fAddDirectory("Preparation", null, null, null, null);
    BookGrouping1.fAddDirectory("Develop_Tests_and_Generate_Files", null, null, null, null);
    BookGrouping1.fAddDirectory("Verify_Fixture", null, null, null, null);
    BookGrouping1.fAddDirectory("Debug_Tests", null, null, null, null);
    BookGrouping1.fAddDirectory("Release_to_Production", null, null, null, null);
  ParamTop.fAddDirectory("Test_Methodologies", null, null, null, null);
  ParamTop.fAddDirectory("Test_Development_Tools", null, null, null, null);
  ParamTop.fAddDirectory("Software_Reference", null, null, null, null);
  ParamTop.fAddDirectory("Quality_Control_Tools", null, null, null, null);
  ParamTop.fAddDirectory("Configuration_and_Diagnostics", null, null, null, null);
  ParamTop.fAddDirectory("i3070_Series_5_ICT_System", null, null, null, null);
  ParamTop.fAddDirectory("i3070_Series_5i_Inline_ICT_System", null, null, null, null);
  ParamTop.fAddDirectory("i3070_Series_5i_Lean_Inline_ICT_System", null, null, null, null);
  ParamTop.fAddDirectory("i3070_Series_5i_4-mod_Inline_ICT_System", null, null, null, null);
}

function  WWHBookGroups_ShowBooks()
{
  return true;
}

function  WWHBookGroups_ExpandAllAtTop()
{
  return false;
}
