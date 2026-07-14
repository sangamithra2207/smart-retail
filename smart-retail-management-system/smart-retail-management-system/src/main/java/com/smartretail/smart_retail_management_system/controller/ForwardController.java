package com.smartretail.smart_retail_management_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class ForwardController {

    @RequestMapping(value = {
        "/login",
        "/pos",
        "/owner",
        "/owner/**",
        "/manager",
        "/manager/**",
        "/customer",
        "/customer/**"
    })
    public String forward() {
        return "forward:/index.html";
    }
}
