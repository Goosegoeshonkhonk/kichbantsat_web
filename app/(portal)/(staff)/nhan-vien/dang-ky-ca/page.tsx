import {CalendarPage} from "../../CalendarPage";
export const metadata={title:"Đăng ký ca",robots:{index:false,follow:false}};
export default function Page({searchParams}:PageProps<"/nhan-vien/dang-ky-ca">){
 return <CalendarPage admin={false} query={searchParams}/>
}
