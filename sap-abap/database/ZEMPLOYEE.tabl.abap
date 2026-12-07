" SE11 table definition reference for ZEMPLOYEE.
" Create as a transparent table in SE11; see documentation/SE11_AND_BUILD.md.
@EndUserText.label : 'Employee'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
define table zemployee {
  key mandt          : abap.clnt not null;
  key employee_id    : abap.char(12) not null;
  employee_name      : abap.char(80);
  email_address      : abap.char(241);
  phone_number       : abap.char(30);
  gender             : abap.char(30);
  department_id      : abap.char(12);
  designation        : abap.char(80);
  joining_date       : abap.dats;
  @Semantics.amount.currencyCode : 'currency_code'
  annual_salary      : abap.curr(15,2);
  currency_code      : abap.cuky;
  employee_status    : abap.char(10);
  created_at         : abap.utclong;
  changed_at         : abap.utclong;
}
