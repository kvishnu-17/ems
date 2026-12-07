CLASS zcx_employee_error DEFINITION
  PUBLIC
  INHERITING FROM cx_static_check
  CREATE PUBLIC.
  PUBLIC SECTION.
    DATA message TYPE string READ-ONLY.
    METHODS constructor
      IMPORTING iv_message TYPE string.
    METHODS get_text REDEFINITION.
ENDCLASS.

CLASS zcx_employee_error IMPLEMENTATION.
  METHOD constructor.
    super->constructor( ).
    message = iv_message.
  ENDMETHOD.

  METHOD get_text.
    result = message.
  ENDMETHOD.
ENDCLASS.
