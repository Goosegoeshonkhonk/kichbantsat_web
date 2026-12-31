import {CalendarPage} from "../../CalendarPage";
export const metadata={title:"Xếp ca",robots:{index:false,follow:false}};
export default function Page({searchParams}:PageProps<"/admin/xep-ca">){
 return <CalendarPage admin={true} query={searchParams}/>
}
